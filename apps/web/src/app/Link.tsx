import type { MouseEvent, ReactNode } from "react";
import { navigate } from "./navigation.ts";

type Props = { to: string; className?: string; isCurrent?: boolean; children: ReactNode };

/** A real link, so that it can be opened in a new tab. A plain click changes the page with motion. */
export function Link({ to, className, isCurrent, children }: Props) {
  const follow = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!isCurrent) void navigate(to);
  };
  return (
    <a
      href={to}
      className={className}
      aria-current={isCurrent ? "page" : undefined}
      onClick={follow}
    >
      {children}
    </a>
  );
}
