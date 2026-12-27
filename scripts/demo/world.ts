import { displayAmount, formatAmount, type IssuedAsset } from "@arrivalpay/core";
import {
  type ContractTimes,
  deployContract,
  readBalance,
  RefundClient,
  SigningSession,
} from "@arrivalpay/stellar";
import { Asset, Keypair } from "@stellar/stellar-sdk";
import { network } from "@arrivalpay/stellar";
import {
  createAccounts,
  deployAssetContract,
  fundAccount,
  keypairSigner,
} from "../lib/testnet-setup.ts";
import { confirmed, type FeeBook, type Money } from "./story.ts";

const ASSET_CODE = "TESTUSD";
const ROLES = [
  "deployer",
  "agent",
  "school",
  "family",
  "checker 1",
  "checker 2",
  "checker 3",
  "stranger",
] as const;
export type Role = (typeof ROLES)[number];

/** One contract and the made-up people around it. The keys exist only while the demo runs. */
export type World = {
  contract: string;
  address: (role: Role) => string;
  client: (role: Role) => RefundClient;
  money: () => Promise<Money>;
};

/** Every example gets its own accounts, so that all of them can run at the same time. */
export async function createWorlds<Name extends string>(
  wasmHash: string,
  plan: Record<Name, ContractTimes>,
  fees: FeeBook,
): Promise<Record<Name, World>> {
  const funder = Keypair.random();
  const issuer = Keypair.random();
  const asset = { code: ASSET_CODE, issuer: issuer.publicKey() };
  const people = Object.entries<ContractTimes>(plan).map(([name, times]) => {
    const keys = Object.fromEntries(ROLES.map((role) => [role, Keypair.random()]));
    return { name, times, keys: keys as Record<Role, Keypair> };
  });

  await fundAccount(funder.publicKey());
  const accounts = await createAccounts({
    funder,
    issuer,
    assetCode: ASSET_CODE,
    holders: people.flatMap(({ keys }) => [
      { key: keys.agent, amount: "100" },
      { key: keys.school, amount: "100" },
      { key: keys.family, amount: "0" },
    ]),
    others: people.flatMap(({ keys }) =>
      ROLES.filter((role) => !["agent", "school", "family"].includes(role)).map((r) => keys[r]),
    ),
  });
  confirmed("Creating the accounts", accounts);
  fees.add("setup", "accounts", accounts.fee ?? "0");

  const [, ...worlds] = await Promise.all([
    createToken(issuer, asset, fees),
    ...people.map(async ({ name, times, keys }) => {
      const world = await createWorld(wasmHash, times, keys, asset, fees);
      return [name, world] as const;
    }),
  ]);
  return Object.fromEntries(worlds) as Record<Name, World>;
}

async function createToken(issuer: Keypair, asset: IssuedAsset, fees: FeeBook): Promise<void> {
  const token = await deployAssetContract(issuer, asset);
  confirmed("Creating the TESTUSD contract", token);
  fees.add("setup", "TESTUSD contract", token.fee ?? "0");
}

async function createWorld(
  wasmHash: string,
  times: ContractTimes,
  keys: Record<Role, Keypair>,
  asset: IssuedAsset,
  fees: FeeBook,
): Promise<World> {
  const address = (role: Role) => keys[role].publicKey();
  const token = new Asset(asset.code, asset.issuer).contractId(network.passphrase);
  const deployed = await deployContract(
    new SigningSession(keypairSigner(keys.deployer)),
    wasmHash,
    {
      token,
      agent: address("agent"),
      checkers: [address("checker 1"), address("checker 2"), address("checker 3")],
      times,
    },
  );
  confirmed("Creating a contract", deployed);
  fees.add("setup", "deployer of contracts", deployed.fee ?? "0");

  const contract = deployed.value!;
  const clients = Object.fromEntries(
    ROLES.map((role) => [role, new RefundClient(contract, keypairSigner(keys[role]))]),
  ) as Record<Role, RefundClient>;
  const balance = async (holder: string) =>
    displayAmount(formatAmount(await readBalance(token, holder)));
  const money = async () => {
    const [family, reserve, school, agent] = await Promise.all(
      [address("family"), contract, address("school"), address("agent")].map(balance),
    );
    return { family: family!, reserve: reserve!, school: school!, agent: agent! };
  };
  return { contract, address, client: (role) => clients[role], money };
}
