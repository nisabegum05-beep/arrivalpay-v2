import { createWorlds } from "@arrivalpay/test-world";
import deployment from "../../../../config/deployments.testnet.json" with { type: "json" };
import type { Example } from "./examples.ts";
import { peopleOf } from "./people.ts";
import type { SetupStepId } from "./state.ts";
import type { SavedDemo } from "./storage.ts";

/** Makes the accounts, the test money and the contract of one demo on Testnet. */
export async function newDemo(
  { id, times, familyStartsWith }: Example,
  onStep: (step: SetupStepId, hash: string) => void,
): Promise<Omit<SavedDemo, "log">> {
  const plan = { visitor: { times, familyStartsWith } };
  const { asset, worlds, visitors } = await createWorlds(
    deployment.wasmHash,
    plan,
    (step, { hash }) => onStep(step, hash),
  );
  const { contract, keys } = worlds.visitor;
  const people = peopleOf({ ...keys, ...visitors });
  return { version: 2, example: id, contract, asset, ...people, links: {} };
}
