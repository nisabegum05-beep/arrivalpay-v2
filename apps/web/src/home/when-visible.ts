type Page = Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;

/**
 * Runs something once, when the page was seen for so long without a break. In a hidden tab it never
 * runs. The function that comes back ends the waiting.
 */
export function whenVisible(ms: number, run: () => void, page: Page = document): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    page.removeEventListener("visibilitychange", watch);
  };
  const watch = () => {
    clearTimeout(timer);
    if (page.visibilityState !== "visible") return;
    timer = setTimeout(() => {
      stop();
      run();
    }, ms);
  };
  page.addEventListener("visibilitychange", watch);
  watch();
  return stop;
}
