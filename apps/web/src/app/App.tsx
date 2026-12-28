import { useEffect, useRef, useSyncExternalStore } from "react";
import { shownPage, subscribe } from "./navigation.ts";
import { TopBar } from "./TopBar.tsx";

export function App() {
  const { page, Screen } = useSyncExternalStore(subscribe, shownPage);
  const main = useRef<HTMLElement>(null);
  const lastPage = useRef(page);
  // A screen reader starts to read at the new page, not at the button that was pressed before.
  useEffect(() => {
    if (lastPage.current !== page) main.current?.focus({ preventScroll: true });
    lastPage.current = page;
  }, [page]);
  return (
    <>
      <TopBar page={page} />
      <main ref={main} tabIndex={-1} key={page}>
        <Screen />
      </main>
    </>
  );
}
