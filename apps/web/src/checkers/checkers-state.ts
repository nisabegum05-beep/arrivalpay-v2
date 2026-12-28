import type { Checker } from "../demo/people.ts";

export type CheckersView = {
  title: string;
  text: string;
  /** Who confirms next. */
  button?: { label: string; checker: Checker };
};

/** So many of the three checkers must confirm the same list. */
export const CHECKS_NEEDED = 2;

export function checkersView(hasList: boolean, confirmations: number): CheckersView {
  if (!hasList)
    return {
      title: "No list to check yet.",
      text: "First the school signs. Only a list from after that counts, so nobody can promise when the result is already known.",
    };
  if (confirmations >= CHECKS_NEEDED)
    return {
      title: "Two checks. The list counts.",
      text: "One checker alone cannot decide anything, and the third is not needed.",
    };
  if (confirmations === 1)
    return {
      title: "One of two checks done.",
      text: "A second checker must confirm exactly the same list.",
      button: { label: "Confirm as the second checker", checker: "checker 2" },
    };
  return {
    title: "A new list is out.",
    text: "The visa office has published its decisions. Each checker reads the list on its own and confirms it.",
    button: { label: "Confirm as the first checker", checker: "checker 1" },
  };
}
