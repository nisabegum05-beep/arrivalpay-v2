import type { ComponentProps, MouseEvent } from "react";
import { navigate } from "./navigation.ts";

type Props = Omit<ComponentProps<"a">, "href" | "onClick"> & { to: string; isCurrent?: boolean };

/** A real link, so that it can be opened in a new tab. A plain click changes the page with motion. */
export function Link({ to, isCurrent, ...rest }: Props) {
  const follow = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // A file that failed to load once is asked for again only by a new page load.
    if (!isCurrent) navigate(to).catch(() => location.assign(to));
  };
  return <a {...rest} href={to} aria-current={isCurrent ? "page" : undefined} onClick={follow} />;
}
