import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { words } from "../testing/demo-state.ts";
import { WalletCard } from "../wallet/WalletCard.tsx";
import type { WalletState } from "../wallet/wallet-state.ts";
import { Chooser } from "./Chooser.tsx";

/** What the cards were given to call, and the wallet that the tab has. */
const { picks, tab } = vi.hoisted(() => ({
  picks: [] as (() => void)[],
  tab: { wallet: { phase: "none" } },
}));
vi.mock("../examples/ExampleCard.tsx", async (original) => {
  const { ExampleCard } = await original<typeof import("../examples/ExampleCard.tsx")>();
  const seen: typeof ExampleCard = (props) => {
    picks.push(props.onPick);
    return <ExampleCard {...props} />;
  };
  return { ExampleCard: seen };
});
vi.mock("../wallet/use-wallet.ts", () => ({ useWallet: () => tab.wallet }));
afterEach(() => {
  picks.length = 0;
  tab.wallet = { phase: "none" };
});

const chooser = (isForLink = false) =>
  renderToStaticMarkup(<Chooser isForLink={isForLink} onPick={vi.fn()} />);
const card = (state: WalletState) =>
  renderToStaticMarkup(<WalletCard state={state} onConnect={vi.fn()} onDisconnect={vi.fn()} />);

describe("the start of a demo", () => {
  it("offers both decisions without a wallet first, and the wallet after them", () => {
    const html = words(chooser());
    expect(html).toMatch(/No wallet needed/);
    expect(html.indexOf("Refused")).toBeGreaterThan(-1);
    expect(html.indexOf("Approved")).toBeGreaterThan(-1);
    expect(html.indexOf("Connect wallet")).toBeGreaterThan(html.indexOf("Approved"));
  });

  it.each<[string, WalletState, string | undefined]>([
    ["a connected wallet as the family", { phase: "connected", address: "GA", xlm: "1" }, "GA"],
    [
      "test accounts only when the wallet is on another network",
      { phase: "wrong-network" },
      undefined,
    ],
  ])("starts an example with %s", (_name, wallet, address) => {
    tab.wallet = wallet;
    const onPick = vi.fn();
    renderToStaticMarkup(<Chooser onPick={onPick} />);
    picks[0]!();
    expect(onPick).toHaveBeenCalledExactlyOnceWith({ example: "refused", wallet: address });
  });

  it("tells someone with a foreign payment link why it cannot be paid here", () => {
    expect(words(chooser(true))).toMatch(/This link needs its demo/);
  });
});

describe("the card of the wallet", () => {
  it("cannot be pressed twice while the wallet asks", () => {
    expect(card({ phase: "connecting" })).toMatch(/aria-disabled="true"/);
    expect(card({ phase: "none" })).toMatch(/aria-disabled="false"/);
  });

  it("offers to disconnect only what is connected", () => {
    expect(words(card({ phase: "none" }))).not.toMatch(/Disconnect/);
    expect(words(card({ phase: "connected", address: "G", xlm: "1" }))).toMatch(/Disconnect/);
  });
});
