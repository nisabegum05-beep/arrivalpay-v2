import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { goToPart, shownPage, subscribe } from "./navigation.ts";
import { SidePages } from "./SidePages.tsx";
import { TopBar } from "./TopBar.tsx";

export function App() {
  const { page, address, Screen } = useSyncExternalStore(subscribe, shownPage);
  const main = useRef<HTMLElement>(null);
  const lastAddress = useRef(address);
  // The first page was not drawn yet when its address was read.
  useLayoutEffect(goToPart, []);
  // A screen reader starts to read at the new page, not at the button that was pressed before.
  useEffect(() => {
    if (lastAddress.current !== address) main.current?.focus({ preventScroll: true });
    lastAddress.current = address;
  }, [address]);
  return (
    <>
      <TopBar page={page} />
      <main ref={main} tabIndex={-1} key={address}>
        <Screen />
      </main>
      <SidePages page={page} main={main} />
    </>
  );
}
