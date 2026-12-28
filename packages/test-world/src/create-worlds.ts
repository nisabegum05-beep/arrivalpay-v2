import type { IssuedAsset } from "@arrivalpay/core";
import {
  type ContractTimes,
  deployContract,
  type InvocationResult,
  network,
  SigningSession,
} from "@arrivalpay/stellar";
import { Asset, Keypair } from "@stellar/stellar-sdk";
import { confirmed } from "./confirmed.ts";
import {
  createAccounts,
  deployAssetContract,
  fundAccount,
  keypairSigner,
} from "./testnet-setup.ts";

const ASSET_CODE = "TESTUSD";
const PARTY_STARTS_WITH = "100";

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
/** Those who hold test dollars. The others only need XLM. */
const HOLDERS: readonly Role[] = ["agent", "school", "family"];

/** The student and the demo merchants. They never touch a contract. */
const VISITORS = ["student", "new school", "tram", "phone shop"] as const;
export type Visitor = (typeof VISITORS)[number];

export type WorldPlan = { times: ContractTimes; familyStartsWith?: string };
/** One contract and the made-up people around it. */
export type TestWorld = { contract: string; keys: Record<Role, Keypair> };
export type TestWorlds<Name extends string> = {
  asset: IssuedAsset;
  issuer: Keypair;
  worlds: Record<Name, TestWorld>;
  visitors: Record<Visitor, Keypair>;
};
export type SetupStep = "accounts" | "token" | "contract";
/** Is told of every setup transaction once it is confirmed. */
export type SetupReport = (step: SetupStep, result: InvocationResult) => void;

/** Every world gets its own accounts, so that all of them can be used at the same time. */
export async function createWorlds<Name extends string>(
  wasmHash: string,
  plan: Record<Name, WorldPlan>,
  report: SetupReport,
): Promise<TestWorlds<Name>> {
  const step = (name: SetupStep, text: string, result: InvocationResult) => {
    confirmed(text, result);
    report(name, result);
  };
  const [funder, issuer] = [Keypair.random(), Keypair.random()];
  const asset = { code: ASSET_CODE, issuer: issuer.publicKey() };
  const people = Object.entries<WorldPlan>(plan).map(([name, terms]) => ({
    name,
    terms,
    keys: newKeys(ROLES),
  }));
  const visitors = newKeys(VISITORS);

  await fundAccount(funder.publicKey());
  const accounts = await createAccounts({
    funder,
    issuer,
    assetCode: ASSET_CODE,
    holders: [
      ...people.flatMap(({ keys, terms }) => [
        { key: keys.agent, amount: PARTY_STARTS_WITH },
        { key: keys.school, amount: PARTY_STARTS_WITH },
        { key: keys.family, amount: terms.familyStartsWith ?? "0" },
      ]),
      ...Object.values(visitors).map((key) => ({ key, amount: "0" })),
    ],
    others: people.flatMap(({ keys }) =>
      ROLES.filter((role) => !HOLDERS.includes(role)).map((role) => keys[role]),
    ),
  });
  step("accounts", "Creating the accounts", accounts);

  const [, ...worlds] = await Promise.all([
    deployAssetContract(issuer, asset).then((token) =>
      step("token", "Creating the TESTUSD contract", token),
    ),
    ...people.map(async ({ name, terms, keys }) => {
      const deployed = await deployFor(wasmHash, terms.times, keys, asset);
      step("contract", "Creating a contract", deployed);
      return [name, { contract: deployed.value!, keys }] as const;
    }),
  ]);
  return { asset, issuer, visitors, worlds: Object.fromEntries(worlds) as Record<Name, TestWorld> };
}

/** The address of the contract that Stellar gives to an asset. */
export function tokenOf({ code, issuer }: IssuedAsset): string {
  return new Asset(code, issuer).contractId(network.passphrase);
}

function newKeys<Who extends string>(names: readonly Who[]): Record<Who, Keypair> {
  return Object.fromEntries(names.map((who) => [who, Keypair.random()])) as Record<Who, Keypair>;
}

function deployFor(
  wasmHash: string,
  times: ContractTimes,
  keys: Record<Role, Keypair>,
  asset: IssuedAsset,
) {
  const address = (role: Role) => keys[role].publicKey();
  return deployContract(new SigningSession(keypairSigner(keys.deployer)), wasmHash, {
    token: tokenOf(asset),
    agent: address("agent"),
    checkers: [address("checker 1"), address("checker 2"), address("checker 3")],
    times,
  });
}
