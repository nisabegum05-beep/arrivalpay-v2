import { hash } from "@stellar/stellar-sdk/base";
import { bytesToHex, hexToBytes32 } from "./hex.ts";

// The contract computes the same bytes in contracts/arrivalpay/src/hashing.rs, and
// test-vectors/byte-format.json pins both. Each label keeps one kind of hash from being passed
// off as another. Hashes are lowercase hex.

export type VisaResult = "Approved" | "Refused";
export type ListRow = { number: string; result: VisaResult };
/** One published decision list. `start` is included and `end` is not, both in unix seconds. */
export type VisaListData = {
  source: string;
  fileSha256: string;
  root: string;
  start: number;
  end: number;
};

const RESULT_BYTE: Record<VisaResult, number> = { Approved: 1, Refused: 2 };
const APPLICATION_NUMBER = /^[A-Z0-9]{1,32}$/;
const U64_BYTES = 8;

export function isApplicationNumber(value: string): boolean {
  return APPLICATION_NUMBER.test(value);
}

/** Identifies the visa office whose lists can settle a promise, from the id in its settings. */
export function sourceId(id: string): string {
  return labelledHash("arrivalpay/source/v1", ascii(id));
}

/** The salt hides the number: without it, a short number is easy to find by trying them all. */
export function promiseCode(source: string, number: string, salt: string): string {
  return labelledHash(
    "arrivalpay/code/v2",
    hexToBytes32(source),
    numberBytes(number),
    hexToBytes32(salt),
  );
}

export function rowLeaf(source: string, { number, result }: ListRow): string {
  return labelledHash(
    "arrivalpay/leaf/v2",
    hexToBytes32(source),
    numberBytes(number),
    Uint8Array.of(RESULT_BYTE[result]),
  );
}

/** The parent of two nodes. Ordering the pair means a proof needs no left or right marks. */
export function merkleNode(a: string, b: string): string {
  const pair = [a, b].map((node) => bytesToHex(hexToBytes32(node))).sort();
  return labelledHash("arrivalpay/node/v2", ...pair.map(hexToBytes32));
}

export function listId({ source, fileSha256, root, start, end }: VisaListData): string {
  return labelledHash(
    "arrivalpay/list/v2",
    hexToBytes32(source),
    hexToBytes32(fileSha256),
    hexToBytes32(root),
    u64Bytes(start),
    u64Bytes(end),
  );
}

export function labelledHash(label: string, ...parts: Uint8Array[]): string {
  return bytesToHex(hash(Uint8Array.from([ascii(label), ...parts].flatMap((part) => [...part]))));
}

function ascii(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** The length comes first, so that a number can never run into the field after it. */
function numberBytes(number: string): Uint8Array {
  if (!isApplicationNumber(number))
    throw new Error("An application number has 1 to 32 capital letters or digits.");
  return Uint8Array.of(number.length, ...ascii(number));
}

function u64Bytes(seconds: number): Uint8Array {
  if (!Number.isSafeInteger(seconds) || seconds < 0)
    throw new Error("A time must be a whole number of seconds since 1970.");
  const bytes = new Uint8Array(U64_BYTES);
  new DataView(bytes.buffer).setBigUint64(0, BigInt(seconds));
  return bytes;
}
