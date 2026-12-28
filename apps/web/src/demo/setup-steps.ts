import { shown } from "../ui/amount.ts";
import type { SetupStepId } from "./state.ts";
import { READY_MONEY, SCHOOL_LIMIT } from "./terms.ts";

/** Told while the visitor waits, so that the waiting already explains who does what. */
export const SETUP_STEPS: { id: SetupStepId; title: string; text: string }[] = [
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
  {
    id: "deposit",
    title: `The agency puts in ${shown(READY_MONEY)}`,
    text: "Refunds are paid from this ready money.",
  },
  {
    id: "limit",
    title: `The school may promise up to ${shown(SCHOOL_LIMIT)}`,
    text: "The agency sets this limit. The school puts in nothing.",
  },
];
