export type Page = "home" | "family";
export type Direction = "forward" | "back";

export function pageAt(path: string): Page {
  return path.replace(/\/$/, "") === "/family" ? "family" : "home";
}

/** Both are positions in the history of the tab. */
export function directionTo(from: number, to: number): Direction {
  return to < from ? "back" : "forward";
}
