import { useStart } from "../app/use-start.ts";
import { Mouse } from "../drawings/Mouse.tsx";
import { EXAMPLE_IDS } from "../examples/cards.ts";
import { ExampleCard } from "../examples/ExampleCard.tsx";
import { WalletLink } from "../wallet/WalletLink.tsx";
import { Underlined } from "./Underlined.tsx";
import "./ending.css";

export function Ending() {
  const { start, problem } = useStart();
  return (
    <section className="ending" aria-labelledby="ending">
      <div>
        <h2 id="ending">
          <Underlined text="Which decision do you want to try?" word="decision" />
        </h2>
        {problem && <p role="alert">{problem}</p>}
        <div className="ending-cards">
          {EXAMPLE_IDS.map((id) => (
            <ExampleCard key={id} id={id} onPick={() => start({ example: id })} />
          ))}
        </div>
        <div className="own-wallet">
          <WalletLink />
          <p>No wallet needed.</p>
        </div>
      </div>
      <aside className="card">
        <div className="glad-student">
          <Mouse pose="cheering" />
        </div>
        <h3>About this demo</h3>
        <p>
          It runs on Stellar Testnet with test money. The school, the agency, the checkers and the
          sellers are made up, and you play them all. No real application number is used.
        </p>
      </aside>
    </section>
  );
}
