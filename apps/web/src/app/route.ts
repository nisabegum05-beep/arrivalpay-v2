/** Everyone in the story has a page. They lie side by side in this order. */
export const ROLE_PAGES = ["family", "school", "agency", "checkers", "student"] as const;
export type RolePage = (typeof ROLE_PAGES)[number];
export const ROLE_NAMES: Record<RolePage, string> = {
  family: "Family",
  school: "School",
  agency: "Agency",
  checkers: "Checkers",
  student: "Student",
};
/** `start` lets a visitor pick an example and connect a wallet. `pay` opens a payment link. */
export type Page = "home" | "start" | RolePage | "pay";
export type Direction = "forward" | "back";

/** From left to right. */
const PAGES: readonly Page[] = ["home", "start", ...ROLE_PAGES, "pay"];

export function pageAt(path: string): Page {
  const name = path.replaceAll("/", "");
  return PAGES.find((page) => page === name) ?? "home";
}

export function directionBetween(from: Page, to: Page): Direction {
  return PAGES.indexOf(to) < PAGES.indexOf(from) ? "back" : "forward";
}

/** The next person on that side. The first and the last one have a neighbour on one side only. */
export function pageBeside(page: Page, direction: Direction): RolePage | undefined {
  const place = ROLE_PAGES.findIndex((role) => role === page);
  if (place < 0) return undefined;
  return ROLE_PAGES[place + (direction === "forward" ? 1 : -1)];
}
