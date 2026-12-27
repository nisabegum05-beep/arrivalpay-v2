import { StellarError } from "./stellar-error.ts";

export type SorobanErrorCode =
  | "ALREADY_EXISTS"
  | "NOT_FOUND"
  | "INVALID_CONFIG"
  | "INVALID_TERMS"
  | "LIMIT_EXCEEDED"
  | "NOT_CHECKER"
  | "INVALID_LIST"
  | "LIST_NOT_CONFIRMED"
  | "WRONG_SOURCE"
  | "OLD_LIST"
  | "INVALID_PROOF"
  | "EXPIRED"
  | "TOO_EARLY"
  | "TOO_LATE"
  | "ALREADY_SETTLED"
  | "ALREADY_CLOSED"
  | "WRONG_STATE"
  | "NOT_ENOUGH_MONEY"
  | "WRONG_AMOUNT"
  | "NOT_ANNOUNCED"
  | "ACCOUNT_MISSING"
  | "WALLET_REJECTED"
  | "WALLET_CHANGED"
  | "SIMULATION_FAILED"
  | "TRANSACTION_FAILED"
  | "INVALID_RESPONSE"
  | "NETWORK";

export class SorobanError extends Error {
  readonly code: SorobanErrorCode;

  constructor(code: SorobanErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "SorobanError";
  }
}

/**
 * Mirrors the error codes of contracts/arrivalpay. They start at 101 because the token contract
 * returns low codes of its own through the same call, such as #10 for a missing balance.
 */
const CONTRACT_ERRORS: Record<number, [SorobanErrorCode, string]> = {
  101: ["ALREADY_EXISTS", "A promise with this code already exists for this school."],
  102: ["NOT_FOUND", "The contract has no such record."],
  103: ["INVALID_CONFIG", "The contract settings are not valid."],
  104: [
    "INVALID_TERMS",
    "The terms are not valid. Check the amount, the end date and the addresses.",
  ],
  105: ["LIMIT_EXCEEDED", "This promise would exceed the limit the agent set for the school."],
  106: ["NOT_CHECKER", "This account is not one of the three list checkers."],
  107: ["INVALID_LIST", "The period of this decision list is not valid."],
  108: ["LIST_NOT_CONFIRMED", "Two checkers have not confirmed this decision list yet."],
  109: ["WRONG_SOURCE", "This decision list comes from another visa office."],
  110: ["OLD_LIST", "This decision list starts before the promise was signed."],
  111: [
    "INVALID_PROOF",
    "The application number or the proof does not match the promise and the list.",
  ],
  112: ["EXPIRED", "The time to prove a decision for this promise has passed."],
  113: ["TOO_EARLY", "It is too early for this action."],
  114: ["TOO_LATE", "The announced withdrawal is no longer valid. Announce it again."],
  115: ["ALREADY_SETTLED", "A decision was already recorded for this promise."],
  116: ["ALREADY_CLOSED", "This promise is already closed."],
  117: ["WRONG_STATE", "This action is not possible in the current state of the promise."],
  118: ["NOT_ENOUGH_MONEY", "The contract does not hold enough free money for this."],
  119: ["WRONG_AMOUNT", "The amount is not the expected one."],
  120: ["NOT_ANNOUNCED", "No withdrawal was announced."],
};

/** Soroban RPC surfaces a failed `Result::Err` as a message containing
 * "Error(Contract, #N)". There is no structured field for it. */
export function parseContractErrorCode(message: string): number | undefined {
  const match = /Error\(Contract, #(\d+)\)/.exec(message);
  return match ? Number(match[1]) : undefined;
}

export function contractError(code: number): SorobanError {
  const [errorCode, text] = CONTRACT_ERRORS[code] ?? [
    "INVALID_RESPONSE",
    "The contract rejected this call.",
  ];
  return new SorobanError(errorCode, text);
}

export function safeSimulationError(message: string): SorobanError {
  const code = parseContractErrorCode(message);
  if (code !== undefined) return contractError(code);
  return new SorobanError(
    "SIMULATION_FAILED",
    "The network rejected this request before any signature was needed. Refresh and try again.",
  );
}

export function safeContractError(error: unknown): SorobanError {
  if (error instanceof SorobanError) return error;
  if (error instanceof StellarError)
    return new SorobanError(
      error.code === "WALLET_REJECTED" ? "WALLET_REJECTED" : "WALLET_CHANGED",
      error.message,
    );
  return new SorobanError(
    "NETWORK",
    "Could not reach Stellar Testnet. Check your connection and try again.",
  );
}
