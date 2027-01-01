import { createContext, useContext } from "react";
import { lineOf, type Result } from "./results.ts";

/** By the hash of the transaction. Empty until somebody asks. */
export const Results = createContext<ReadonlyMap<string, Result>>(new Map());

/** What Stellar said about the transaction above it. */
export function CheckedLine({ hash }: { hash: string }) {
  const result = useContext(Results).get(hash);
  if (!result) return null;
  return (
    <span className="checked" data-state={result.state}>
      {lineOf(result)}
    </span>
  );
}
