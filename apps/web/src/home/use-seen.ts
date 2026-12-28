import { type RefObject, useEffect, useState } from "react";

/** Not at the very edge, where nobody looks yet. */
const ABOVE_THE_EDGE = "0px 0px -16%";

/** Whether this has come up into the window. Further down again, it is as if it was never seen. */
export function useSeen(element: RefObject<HTMLElement | null>): boolean {
  const [isSeen, setSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setSeen(entry!.isIntersecting || entry!.boundingClientRect.top < 0),
      { rootMargin: ABOVE_THE_EDGE },
    );
    observer.observe(element.current!);
    return () => observer.disconnect();
  }, [element]);
  return isSeen;
}
