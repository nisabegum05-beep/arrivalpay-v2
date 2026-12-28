import { EXAMPLE_IDS } from "../examples/cards.ts";
import { ExampleCard } from "../examples/ExampleCard.tsx";
import { startDemo } from "./use-demo.ts";
import "./chooser.css";

/** For someone who opens this page directly: nothing has been started in this tab. */
export function Chooser() {
  return (
    <section className="chooser">
      <h1>Which decision do you want to try?</h1>
      <p>Both run with your own test accounts on Stellar. No wallet needed.</p>
      <div>
        {EXAMPLE_IDS.map((id) => (
          <ExampleCard key={id} id={id} onPick={() => startDemo(id)} />
        ))}
      </div>
    </section>
  );
}
