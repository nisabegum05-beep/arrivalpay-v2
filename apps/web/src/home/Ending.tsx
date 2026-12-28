import { Link } from "../app/Link.tsx";
import { useStart } from "../app/use-start.ts";
import { Mouse } from "../drawings/Mouse.tsx";
import { EXAMPLE_IDS } from "../examples/cards.ts";
import { ExampleCard } from "../examples/ExampleCard.tsx";
import "./ending.css";

export function Ending() {
  const { start, problem } = useStart();
  return (
    <section className="ending" aria-labelledby="ending">
      <div>
        <h2 id="ending">Which decision do you want to try?</h2>
        {problem && <p role="alert">{problem}</p>}
        <div className="ending-cards">
          {EXAMPLE_IDS.map((id) => (
            <ExampleCard key={id} id={id} onPick={() => start({ example: id })} />
          ))}
        </div>
        <p className="own-wallet">
          No wallet needed. <Link to="/start">Or use your own</Link>.
        </p>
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
