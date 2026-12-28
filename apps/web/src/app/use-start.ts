import { useState } from "react";
import type { Start } from "../examples/cards.ts";
import { navigate } from "./navigation.ts";

/** Pressing again would not help: the browser remembers that a file failed, and asks for it only after a reload. */
export const NOT_LOADED =
  "The next page could not be loaded. Check your connection, then reload this page.";

/** Starts an example and opens it on the page of the family. */
export function useStart() {
  const [problem, setProblem] = useState<string>();
  const start = (chosen: Start) => {
    setProblem(undefined);
    navigate("/family", chosen).catch(() => setProblem(NOT_LOADED));
  };
  return { start, problem };
}
