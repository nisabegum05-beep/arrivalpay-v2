import { parseVisaSource, type VisaSource } from "@arrivalpay/core";
import { type ContractTimes, SHORT_TIMES, STANDARD_TIMES } from "@arrivalpay/stellar";
import type { MadeUpNumbers } from "@arrivalpay/test-world";
import madeUp from "../../../../config/made-up-lists.json" with { type: "json" };
import czechia from "../../../../config/sources/test-cz.json" with { type: "json" };
import ireland from "../../../../config/sources/test-ie.json" with { type: "json" };
import type { DemoId } from "../examples/cards.ts";
import { READY_MONEY, TOO_LITTLE } from "./terms.ts";

/** One made-up application at a made-up visa office. The product is the same for every country. */
export type Example = {
  id: DemoId;
  office: VisaSource;
  /** Everything on the list that this office publishes. */
  list: MadeUpNumbers;
  number: string;
  familyStartsWith: string;
  /** What the agency puts in before the school signs. */
  readyMoney: bigint;
  times: ContractTimes;
  /** How long the promise runs, in seconds. */
  term: number;
};

const DAY = 86_400;
/** The rules want 270 to 365 days, and with short time limits at most one hour. */
const [TERM, SHORT_TERM] = [300 * DAY, 3_000];

const usual = { familyStartsWith: "0", readyMoney: READY_MONEY, times: STANDARD_TIMES, term: TERM };
const inIreland = { office: parseVisaSource(ireland), list: madeUp["test-ie"] };
const inCzechia = { office: parseVisaSource(czechia), list: madeUp["test-cz"] };

export const EXAMPLES: Record<DemoId, Example> = {
  refused: { id: "refused", ...inIreland, number: inIreland.list.refused, ...usual },
  approved: {
    id: "approved",
    ...inCzechia,
    number: inCzechia.list.other,
    ...usual,
    familyStartsWith: "40",
  },
  "too-low": {
    id: "too-low",
    ...inCzechia,
    number: inCzechia.list.refused,
    ...usual,
    readyMoney: TOO_LITTLE,
  },
  late: {
    id: "late",
    ...inIreland,
    number: inIreland.list.refused,
    ...usual,
    times: SHORT_TIMES,
    term: SHORT_TERM,
  },
};

/** Whether the days of the rules are seconds here, so that a visitor can see them pass. */
export const hasShortTimes = ({ times }: Example) => times.lateGrace < DAY;
