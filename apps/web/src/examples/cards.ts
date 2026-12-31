import madeUp from "../../../../config/made-up-lists.json" with { type: "json" };
import czechia from "../../../../config/sources/test-cz.json" with { type: "json" };
import ireland from "../../../../config/sources/test-ie.json" with { type: "json" };

export type ExampleId = "refused" | "approved";
/** The two examples, and two that show what happens when something goes wrong. */
export type DemoId = ExampleId | "too-low" | "late";
/** What a visitor picks. Without the address of a wallet the family gets a test account, too. */
export type Start = {
  example: DemoId;
  wallet?: string;
  /** The visitor watches, and the demo does the steps. */
  isPlayed?: boolean;
};
/**
 * What the two example cards say. This file does not load the Stellar code, so that the first page
 * opens quickly.
 */
export type CardText = {
  result: "Refused" | "Approved";
  outcome: string;
  country: string;
  number: string;
};

export const CARDS: Record<ExampleId, CardText> = {
  refused: {
    result: "Refused",
    outcome: "The family gets its refund.",
    country: ireland.country,
    number: madeUp["test-ie"].refused,
  },
  approved: {
    result: "Approved",
    outcome: "The promise closes. No refund is needed.",
    country: czechia.country,
    number: madeUp["test-cz"].other,
  },
};
export const EXAMPLE_IDS = Object.keys(CARDS) as ExampleId[];
