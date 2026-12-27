import { compareRefundFile, type FileMismatch, type RefundFile } from "@arrivalpay/core";
import { readPromise, readSchool, type RefundPromise } from "./reads.ts";

export type FileCheck = { promise: RefundPromise | null; mismatches: FileMismatch[] };

/**
 * Compares a family's file with the promise in the contract. An empty list of mismatches means
 * that they agree. A failed connection throws, because it says nothing about the file.
 */
export async function checkFileOnChain(file: RefundFile): Promise<FileCheck> {
  const promise = await readPromise(file.contract, file);
  if (promise) {
    const terms = { ...promise, school: file.school, code: file.code };
    return { promise, mismatches: compareRefundFile(file, terms) };
  }
  const { limit, openTotal } = await readSchool(file.contract, file.school);
  const isKnown = limit > 0n || openTotal > 0n;
  return {
    promise,
    mismatches: [
      isKnown
        ? {
            field: "code",
            message:
              "This school has not signed a promise with the code in your file. Ask the school for the right file.",
          }
        : {
            field: "school",
            message:
              "This contract does not know the school in your file. Ask the school for the right file.",
          },
    ],
  };
}
