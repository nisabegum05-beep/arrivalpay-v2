import { NewTabLink } from "../ui/NewTabLink.tsx";
import { CONTRACT, PROOFS, transactionPage } from "./proofs.ts";
import { Underlined } from "./Underlined.tsx";
import "./proofs.css";

export function Proofs() {
  return (
    <section className="band proofs" aria-labelledby="proofs">
      <h2 id="proofs">
        <Underlined text="Every step can be looked up" word="looked up" />
      </h2>
      <p className="band-lead">
        These transactions are from one run of our demo on 27&nbsp;December&nbsp;2026. When you try
        it, you get your own.
      </p>
      <div>
        {PROOFS.map(({ title, steps }) => (
          <div key={title}>
            <h3>{title}</h3>
            <ol>
              {steps.map(([what, hash]) => (
                <li key={hash}>
                  <NewTabLink href={transactionPage(hash)}>{what}</NewTabLink>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className="soft">
        The rules are in a contract on Stellar.{" "}
        <NewTabLink href={transactionPage(CONTRACT)}>This one stays online.</NewTabLink>
      </p>
    </section>
  );
}
