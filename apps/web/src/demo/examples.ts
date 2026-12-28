import { parseVisaSource, type VisaSource } from "@arrivalpay/core";
import type { MadeUpNumbers } from "@arrivalpay/test-world";
import madeUp from "../../../../config/made-up-lists.json" with { type: "json" };
import czechia from "../../../../config/sources/test-cz.json" with { type: "json" };
import ireland from "../../../../config/sources/test-ie.json" with { type: "json" };
import { CARDS, type ExampleId } from "../examples/cards.ts";

/** One made-up application at a made-up visa office. The product is the same for every country. */
export type Example = {
  id: ExampleId;
  office: VisaSource;
  /** Everything on the list that this office publishes. */
  list: MadeUpNumbers;
  number: string;
  familyStartsWith: string;
};

export const EXAMPLES: Record<ExampleId, Example> = {
  refused: {
    id: "refused",
    office: parseVisaSource(ireland),
    list: madeUp["test-ie"],
    number: CARDS.refused.number,
    familyStartsWith: "0",
  },
  approved: {
    id: "approved",
    office: parseVisaSource(czechia),
    list: madeUp["test-cz"],
    number: CARDS.approved.number,
    familyStartsWith: "40",
  },
};
