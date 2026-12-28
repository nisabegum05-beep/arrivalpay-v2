import { displayAmount, formatAmount, type IssuedAsset } from "@arrivalpay/core";
import {
  type CallResult,
  type KnownOffer,
  readBalance,
  RefundClient,
  SigningSession,
} from "@arrivalpay/stellar";
import {
  createWorlds as createOnTestnet,
  keypairSigner,
  offerAsset,
  type Role,
  type SetupStep,
  type TestWorld,
  tokenOf,
  type Visitor,
  type WorldPlan,
} from "@arrivalpay/test-world";
import type { Balances, FeeBook } from "./story.ts";

const FEE_NAMES: Record<SetupStep, string> = {
  accounts: "accounts",
  token: "TESTUSD contract",
  contract: "deployer of contracts",
};

/** One contract and the made-up people around it. The keys exist only while the demo runs. */
export type World = {
  contract: string;
  address: (role: Role) => string;
  client: (role: Role) => RefundClient;
  money: () => Promise<Balances>;
};

/** The student and the demo merchants. They never touch a contract. */
export type Visitors = {
  asset: IssuedAsset;
  address: (who: Visitor) => string;
  student: SigningSession;
  balance: (address: string) => Promise<string>;
  /** Lets this demo itself sell TESTUSD for XLM, because no market knows its made-up asset. */
  offer: (terms: { amount: string; price: string }) => Promise<CallResult<KnownOffer>>;
};
export type Demo<Name extends string> = { worlds: Record<Name, World>; visitors: Visitors };

export async function createWorlds<Name extends string>(
  wasmHash: string,
  plan: Record<Name, WorldPlan>,
  fees: FeeBook,
): Promise<Demo<Name>> {
  const { asset, issuer, worlds, visitors } = await createOnTestnet(
    wasmHash,
    plan,
    (step, { fee }) => fees.add("setup", FEE_NAMES[step], fee ?? "0"),
  );
  const forDemo = Object.entries<TestWorld>(worlds).map(([name, world]) => [
    name,
    worldForDemo(world, asset),
  ]);
  return {
    worlds: Object.fromEntries(forDemo) as Record<Name, World>,
    visitors: {
      asset,
      address: (who) => visitors[who].publicKey(),
      student: new SigningSession(keypairSigner(visitors.student)),
      balance: (address) => shownBalance(asset, address),
      offer: (terms) => offerAsset(issuer, asset, terms),
    },
  };
}

function worldForDemo({ contract, keys }: TestWorld, asset: IssuedAsset): World {
  const address = (role: Role) => keys[role].publicKey();
  const clients = new Map<Role, RefundClient>();
  // One client for each account, because it keeps the transaction whose result is still open.
  const client = (role: Role) => {
    const known = clients.get(role) ?? new RefundClient(contract, keypairSigner(keys[role]));
    clients.set(role, known);
    return known;
  };
  const money = async () => {
    const [family, reserve, school, agent] = await Promise.all(
      [address("family"), contract, address("school"), address("agent")].map((holder) =>
        shownBalance(asset, holder),
      ),
    );
    return { family: family!, reserve: reserve!, school: school!, agent: agent! };
  };
  return { contract, address, client, money };
}

async function shownBalance(asset: IssuedAsset, holder: string): Promise<string> {
  return displayAmount(formatAmount(await readBalance(tokenOf(asset), holder)));
}
