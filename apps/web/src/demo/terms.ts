import { parseAmount } from "@arrivalpay/core";

/** What the agency puts in, how much the school may promise in all, and what it promises here. */
export const READY_MONEY = parseAmount("100");
export const TOO_LITTLE = parseAmount("10");
export const SCHOOL_LIMIT = parseAmount("50");
export const PROMISED = parseAmount("25");
/** What the agency can announce to take out. */
export const TO_TAKE_OUT = parseAmount("50");
