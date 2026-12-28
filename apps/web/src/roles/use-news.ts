import { useState } from "react";

/** True once this has happened while the page was open. After a reload it is no news any more. */
export function useNews(hasHappened: boolean): boolean {
  const [before] = useState(hasHappened);
  return hasHappened && !before;
}
