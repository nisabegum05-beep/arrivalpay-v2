import { EXAMPLE_IDS, type Start } from "../examples/cards.ts";
import { ExampleCard } from "../examples/ExampleCard.tsx";
import { connectWallet, disconnectWallet, useWallet } from "../wallet/use-wallet.ts";
import { WalletCard } from "../wallet/WalletCard.tsx";
import "./chooser.css";

type Props = {
  /** Someone opened a payment link, but the demo that it belongs to is not in this tab. */
  isForLink?: boolean;
  onPick: (start: Start) => void;
};

/** Starts a demo, with test accounts only or with the visitor's own wallet as the family. */
export function Chooser({ isForLink = false, onPick }: Props) {
  const wallet = useWallet();
  const address = wallet.phase === "connected" ? wallet.address : undefined;
  return (
    <section className="chooser">
      <h1>{isForLink ? "This link needs its demo" : "Which decision do you want to try?"}</h1>
      <p>
        {isForLink
          ? "The test accounts that can pay it are only in the tab where the demo was started. You can start your own."
          : "Both run with your own test accounts on Stellar. No wallet needed."}
      </p>
      <div className="chooser-cards">
        {EXAMPLE_IDS.map((example) => (
          <ExampleCard
            key={example}
            id={example}
            onPick={() => onPick({ example, wallet: address })}
          />
        ))}
      </div>
      <WalletCard
        state={wallet}
        onConnect={() => void connectWallet()}
        onDisconnect={() => void disconnectWallet()}
      />
    </section>
  );
}
