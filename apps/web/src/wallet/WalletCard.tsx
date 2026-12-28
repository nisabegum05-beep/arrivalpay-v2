import { Purse } from "../drawings/Purse.tsx";
import { Button } from "../ui/Button.tsx";
import { type WalletState, walletWords } from "./wallet-state.ts";
import "./wallet.css";

type Props = { state: WalletState; onConnect: () => void; onDisconnect: () => void };

/** For a visitor who wants to sign with an own wallet. Nobody needs one. */
export function WalletCard({ state, onConnect, onDisconnect }: Props) {
  const { title, text, button } = walletWords(state);
  const isConnected = state.phase === "connected";
  return (
    <section className="wallet card" data-connected={isConnected} aria-labelledby="wallet">
      <Purse isConnected={isConnected} />
      <div role="status">
        <h2 id="wallet">{title}</h2>
        <p>{text}</p>
      </div>
      <Button
        kind={isConnected ? "second" : "small"}
        progress={state.phase === "connecting" ? button : undefined}
        onPress={isConnected ? onDisconnect : onConnect}
      >
        {button}
      </Button>
    </section>
  );
}
