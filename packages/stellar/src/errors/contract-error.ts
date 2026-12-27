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
  | "TOKEN_BALANCE"
  | "TOKEN_TRUSTLINE"
  | "FAMILY_ACCOUNT"
  | "WRONG_FILE"
  | "NOT_LISTED"
  | "OTHER_SIGNATURE"
  | "FEE_LIMIT"
  | "NEEDS_RENEWAL"
  | "NETWORK_BUSY"
  | "NOT_CONFIRMED"
  | "WRONG_NETWORK"
  | "ACCOUNT_MISSING"
  | "WALLET_REJECTED"
  | "WALLET_CHANGED"
  | "SIMULATION_FAILED"
  | "TRANSACTION_FAILED"
  | "INVALID_RESPONSE"
  | "NETWORK";

export const NETWORK_BUSY = "Stellar Testnet is busy and has not taken this request yet.";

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
export const CONTRACT_ERRORS: Record<number, [SorobanErrorCode, string]> = {
  101: ["ALREADY_EXISTS", "This school already has a promise with this code."],
  102: ["NOT_FOUND", "The contract has no such promise or list."],
  103: ["INVALID_CONFIG", "The contract cannot be set up with these checkers, times or fee."],
  104: ["INVALID_TERMS", "Check the amount, the end date and the addresses. One is not allowed."],
  105: ["LIMIT_EXCEEDED", "This promise is above the limit that the agent set for the school."],
  106: ["NOT_CHECKER", "This account is not one of the three list checkers."],
  107: ["INVALID_LIST", "The dates of this decision list are not allowed."],
  108: ["LIST_NOT_CONFIRMED", "Two checkers have not confirmed this decision list yet."],
  109: ["WRONG_SOURCE", "This decision list comes from another visa office."],
  110: ["OLD_LIST", "This decision list starts before the school signed the promise."],
  111: ["INVALID_PROOF", "The application does not match the promise and the decision list."],
  112: ["EXPIRED", "The time to prove a decision for this promise is over."],
  113: ["TOO_EARLY", "It is too early for this. The waiting time is not over yet."],
  114: ["TOO_LATE", "The announced withdrawal is no longer valid. Announce it again."],
  115: ["ALREADY_SETTLED", "The decision on this application is already recorded."],
  116: ["ALREADY_CLOSED", "This promise is already closed."],
  117: ["WRONG_STATE", "This is not possible in the current state of the promise."],
  118: ["NOT_ENOUGH_MONEY", "The contract does not hold enough free money for this."],
  119: ["WRONG_AMOUNT", "The amount does not match the promised or announced amount."],
  120: ["NOT_ANNOUNCED", "The agent has not announced a withdrawal, so nothing can be taken out."],
};

/** The two errors of the token contract that a payment can meet. */
const TOKEN_ERRORS: Record<number, [SorobanErrorCode, string]> = {
  10: [
    "TOKEN_BALANCE",
    "The payment is not possible: the payer has too little, or the receiver has no room for it.",
  ],
  13: ["TOKEN_TRUSTLINE", "One of the accounts has no trustline for this asset."],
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
  const token = code !== undefined ? TOKEN_ERRORS[code] : undefined;
  if (token) return new SorobanError(...token);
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
