import type { ReactNode } from "react";

type Props = { href: string; children: ReactNode };

/** A link to a page that is not ours. The demo of this tab stays open. */
export function NewTabLink({ href, children }: Props) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}
