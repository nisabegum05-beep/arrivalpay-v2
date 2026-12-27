import { displayAmount, formatAmount, type IssuedAsset } from "@arrivalpay/core";
import {
  type ContractTimes,
  deployContract,
  type InvocationResult,
  network,
  readBalance,
  RefundClient,
  SigningSession,
} from "@arrivalpay/stellar";
import { Asset, Keypair } from "@stellar/stellar-sdk";
import {
  createAccounts,
  deployAssetContract,
  fundAccount,
  keypairSigner,
  offerAsset,
} from "../lib/testnet-setup.ts";
import { type Balances, confirmed, type FeeBook } from "./story.ts";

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
  money: () => Promise<Balances>;
};
type Plan = { times: ContractTimes; familyStartsWith?: string };

const VISITORS = ["student", "new school", "tram", "phone shop"] as const;
type Visitor = (typeof VISITORS)[number];
/** The student and the demo merchants. They never touch a contract. */
export type Visitors = {
  asset: IssuedAsset;
  address: (who: Visitor) => string;
  student: SigningSession;
  balance: (address: string) => Promise<string>;
  /** Lets this demo itself sell TESTUSD for XLM, because no market knows its made-up asset. */
  offer: (terms: { amount: string; price: string }) => Promise<InvocationResult>;
};
export type Demo<Name extends string> = { worlds: Record<Name, World>; visitors: Visitors };

/** Every example gets its own accounts, so that all of them can run at the same time. */
export async function createWorlds<Name extends string>(
  wasmHash: string,
  plan: Record<Name, Plan>,
  fees: FeeBook,
): Promise<Demo<Name>> {
  const funder = Keypair.random();
  const issuer = Keypair.random();
  const asset = { code: ASSET_CODE, issuer: issuer.publicKey() };
  const people = Object.entries<Plan>(plan).map(([name, { times, familyStartsWith = "0" }]) => ({
    name,
    times,
    familyStartsWith,
    keys: newKeys(ROLES),
  }));
  const visitors = newKeys(VISITORS);

  await fundAccount(funder.publicKey());
  const accounts = await createAccounts({
    funder,
    issuer,
    assetCode: ASSET_CODE,
    holders: [
      ...people.flatMap(({ keys, familyStartsWith }) => [
        { key: keys.agent, amount: "100" },
        { key: keys.school, amount: "100" },
        { key: keys.family, amount: familyStartsWith },
      ]),
      ...Object.values(visitors).map((key) => ({ key, amount: "0" })),
    ],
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
  return {
    worlds: Object.fromEntries(worlds) as Record<Name, World>,
    visitors: {
      asset,
      address: (who) => visitors[who].publicKey(),
      student: new SigningSession(keypairSigner(visitors.student)),
      balance: (address) => shownBalance(asset, address),
      offer: (terms) => offerAsset(issuer, asset, terms),
    },
  };
}

function newKeys<Who extends string>(names: readonly Who[]): Record<Who, Keypair> {
  return Object.fromEntries(names.map((who) => [who, Keypair.random()])) as Record<Who, Keypair>;
}

const tokenOf = ({ code, issuer }: IssuedAsset) =>
  new Asset(code, issuer).contractId(network.passphrase);

async function shownBalance(asset: IssuedAsset, holder: string): Promise<string> {
  return displayAmount(formatAmount(await readBalance(tokenOf(asset), holder)));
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
  const deployed = await deployContract(
    new SigningSession(keypairSigner(keys.deployer)),
    wasmHash,
    {
      token: tokenOf(asset),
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
  const money = async () => {
    const [family, reserve, school, agent] = await Promise.all(
      [address("family"), contract, address("school"), address("agent")].map((holder) =>
        shownBalance(asset, holder),
      ),
    );
    return { family: family!, reserve: reserve!, school: school!, agent: agent! };
  };
  return { contract, address, client: (role) => clients[role], money };
}
