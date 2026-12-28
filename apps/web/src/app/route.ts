/** Everyone in the story has a page. */
export const ROLE_PAGES = ["family", "school", "agency", "checkers", "student"] as const;
export type RolePage = (typeof ROLE_PAGES)[number];
/** `start` lets a visitor pick an example and connect a wallet. `pay` opens a payment link. */
export type Page = "home" | "start" | RolePage | "pay";
export type Direction = "forward" | "back";

const PAGES: readonly Page[] = ["start", ...ROLE_PAGES, "pay"];

export function pageAt(path: string): Page {
  const name = path.replaceAll("/", "");
  return PAGES.find((page) => page === name) ?? "home";
}

/** Both are positions in the history of the tab. */
export function directionTo(from: number, to: number): Direction {
  return to < from ? "back" : "forward";
}
