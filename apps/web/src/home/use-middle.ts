import { type RefObject, useEffect, useState } from "react";

/** The line that counts, from the top. On a phone the picture covers what is above it. */
const LINE = "-62% 0px -38%";

/** Which child of this list is being read: its position, or -1 before the first one. */
export function useMiddle(list: RefObject<HTMLElement | null>): number {
  const [current, setCurrent] = useState(-1);
  useEffect(() => {
    const children = [...list.current!.children];
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.find((entry) => entry.isIntersecting);
        if (reached) setCurrent(children.indexOf(reached.target));
      },
      { rootMargin: LINE },
    );
    for (const child of children) observer.observe(child);
    return () => observer.disconnect();
  }, [list]);
  return current;
}
