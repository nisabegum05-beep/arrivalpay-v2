import { shown } from "../ui/amount.ts";
import type { Example } from "./examples.ts";
import type { SetupStepId } from "./state.ts";
import { SCHOOL_LIMIT } from "./terms.ts";

export type SetupStepText = { id: SetupStepId; title: string; text: string };

const WALLET: SetupStepText = {
  id: "wallet",
  title: "Your wallet joins",
  text: "It asks you to sign once, so that it can hold the test dollar.",
};

/** Told while the visitor waits, so that the waiting already explains who does what. */
export const setupSteps = ({ readyMoney }: Example, hasWallet: boolean): SetupStepText[] => [
  {
    id: "accounts",
    title: "Everyone gets an account",
    text: "The family, the school, the agency and three checkers.",
  },
  {
    id: "token",
    title: "A test dollar is made",
    text: "It is worth nothing outside this demo.",
  },
  {
    id: "contract",
    title: "The rules go online",
    text: "Nobody can change them later. We cannot either.",
  },
  ...(hasWallet ? [WALLET] : []),
  {
    id: "deposit",
    title: `The agency puts in ${shown(readyMoney)}`,
    text: "Refunds are paid from this ready money.",
  },
  {
    id: "limit",
    title: `The school may promise up to ${shown(SCHOOL_LIMIT)}`,
    text: "The agency sets this limit. The school puts in nothing.",
  },
];
