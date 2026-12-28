import { parseAmount } from "@arrivalpay/core";

/** What the agency puts in, how much the school may promise in all, and what it promises here. */
export const READY_MONEY = parseAmount("100");
export const SCHOOL_LIMIT = parseAmount("50");
export const PROMISED = parseAmount("25");
/** How long the promise runs. The contract allows 270 to 365 days. */
export const TERM_DAYS = 300;
