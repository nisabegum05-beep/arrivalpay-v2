import { hash, StrKey } from "@stellar/stellar-sdk/base";
import { formatAmount, parseAmount } from "../amount/amount.ts";
import { isApplicationNumber, promiseCode, sourceId } from "../format/hashing.ts";
import { bytesToHex, randomHex32 } from "../format/hex.ts";
import { isNumberOf, type VisaSource } from "../sources/visa-source.ts";

/**
 * What a family keeps. It holds the application number and the salt, which prove that a promise is
 * about this application, so neither may appear in an error or a log.
 */
export type RefundFile = {
  network: "testnet";
  contract: string;
  school: string;
  /** The id of the visa office in its settings. */
  office: string;
  family: string;
  amount: bigint;
  number: string;
  salt: string;
  code: string;
  /** Unix seconds. */
  termEnd: number;
};

const FILE_TYPE = "arrivalpay/refund-file/v1";
const HEX32 = /^[0-9a-f]{64}$/;

/** Made before the school signs, because the promise is stored under the code in this file. */
export function createRefundFile(
  office: VisaSource,
  terms: Pick<RefundFile, "contract" | "school" | "family" | "amount" | "number" | "termEnd">,
): RefundFile {
  if (!office.movesMoney)
    throw new Error(
      "The lists of this visa office can only be checked. No promise is made for it.",
    );
  if (!isNumberOf(office, terms.number))
    throw new Error("This is not an application number of the chosen visa office.");
  const salt = randomHex32();
  const code = promiseCode(sourceId(office.id), terms.number, salt);
  const file: RefundFile = { ...terms, network: "testnet", office: office.id, salt, code };
  checkFields(file);
  return file;
}

/** The text to save. The checksum shows a damaged copy; it does not prove who made the file. */
export function refundFileText(file: RefundFile): string {
  const fields = {
    type: FILE_TYPE,
    network: file.network,
    contract: file.contract,
    school: file.school,
    office: file.office,
    family: file.family,
    amount: formatAmount(file.amount),
    number: file.number,
    salt: file.salt,
    code: file.code,
    term_end: file.termEnd,
  };
  return withChecksum(fields);
}

/** Reads a saved file. The code is computed again, so a file cannot name the code of another. */
export function parseRefundFile(text: string): RefundFile {
  const fields = readFields(text);
  const file: RefundFile = {
    network: fields.network as "testnet",
    contract: fields.contract as string,
    school: fields.school as string,
    office: fields.office as string,
    family: fields.family as string,
    amount: readAmount(fields.amount),
    number: fields.number as string,
    salt: fields.salt as string,
    code: fields.code as string,
    termEnd: fields.term_end as number,
  };
  checkFields(file);
  if (promiseCode(sourceId(file.office), file.number, file.salt) !== file.code)
    throw new Error("The code in this refund file does not belong to its application number.");
  return file;
}

function withChecksum(fields: Record<string, unknown>): string {
  const checksum = bytesToHex(hash(new TextEncoder().encode(JSON.stringify(fields))));
  return JSON.stringify({ ...fields, checksum }, null, 2);
}

function readFields(text: string): Record<string, unknown> {
  // Mail programs change line ends, which does not damage the content.
  const saved = text.replaceAll("\r\n", "\n").trim();
  let value: unknown;
  try {
    value = JSON.parse(saved);
  } catch {
    // The parser quotes the text around the fault, which can be the number or the salt.
  }
  if (typeof value !== "object" || value === null || !("type" in value) || value.type !== FILE_TYPE)
    throw new Error("This is not an ArrivalPay refund file, or it is damaged.");
  const fields: Record<string, unknown> = { ...value };
  delete fields.checksum;
  // Writing the content again also catches a repeated field, which the parser accepts.
  if (withChecksum(fields) !== saved)
    throw new Error("This refund file was changed or damaged. Use the original copy.");
  return fields;
}

function readAmount(value: unknown): bigint {
  try {
    return parseAmount(value as string);
  } catch {
    throw fieldError("amount");
  }
}

function checkFields(file: RefundFile): void {
  const isAccount = (value: unknown) =>
    typeof value === "string" && StrKey.isValidEd25519PublicKey(value);
  const isText = (value: unknown, pattern: RegExp) =>
    typeof value === "string" && pattern.test(value);
  const rules: [string, boolean][] = [
    ["network", file.network === "testnet"],
    ["contract", typeof file.contract === "string" && StrKey.isValidContract(file.contract)],
    ["school", isAccount(file.school)],
    ["office", isText(file.office, /^[a-z0-9-]+$/)],
    ["family", isAccount(file.family)],
    ["amount", file.amount > 0n],
    ["number", typeof file.number === "string" && isApplicationNumber(file.number)],
    ["salt", isText(file.salt, HEX32)],
    ["code", isText(file.code, HEX32)],
    ["term_end", Number.isSafeInteger(file.termEnd) && file.termEnd > 0],
  ];
  const wrong = rules.find(([, isValid]) => !isValid);
  if (wrong) throw fieldError(wrong[0]);
}

/** Names the field but never its value. */
function fieldError(field: string): Error {
  return new Error(`The field "${field}" in the refund file is not valid.`);
}
