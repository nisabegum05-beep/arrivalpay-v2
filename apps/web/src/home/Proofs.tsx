import { NewTabLink } from "../ui/NewTabLink.tsx";
import { CheckedLine, Results } from "./check/CheckedLine.tsx";
import { StellarCheck } from "./check/StellarCheck.tsx";
import { useStellarCheck } from "./check/use-stellar-check.ts";
import { FallingStudent } from "./FallingStudent.tsx";
import { Pouring } from "./Pouring.tsx";
import { CODE, CONTRACT, PROOFS, transactionPage } from "./proofs.ts";
import { RealLists } from "./RealLists.tsx";
import { Underlined } from "./Underlined.tsx";
import "./proofs.css";

const LEAD =
  "These transactions are from one run of our demo on 27\u00a0December\u00a02026. When you try it, you get your own.";

export function Proofs() {
  const check = useStellarCheck();
  return (
    <section className="band proofs" aria-labelledby="proofs">
      <FallingStudent />
      <h2 id="proofs">
        <Pouring text="Every step can be" end={<Underlined text="looked up" word="looked up" />} />
      </h2>
      <p className="band-lead">
        <Pouring text={LEAD} />
      </p>
      <StellarCheck {...check} />
      <Results value={check.results}>
        <div className="proof-lists">
          {PROOFS.map(({ title, steps }) => (
            <div key={title}>
              <h3>
                <Pouring text={title} />
              </h3>
              <ol>
                {steps.map(([what, hash]) => (
                  <li key={hash}>
                    <NewTabLink href={transactionPage(hash)}>
                      <Pouring text={what} />
                    </NewTabLink>
                    <CheckedLine hash={hash} />
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <RealLists />
        <p className="soft">
          <Pouring text="The rules are in a contract on Stellar." />{" "}
          <NewTabLink href={transactionPage(CONTRACT)}>
            <Pouring text="This one stays online." />
          </NewTabLink>{" "}
          <Pouring text="All of the code is" />{" "}
          <NewTabLink href={CODE}>
            <Pouring text="on GitHub." />
          </NewTabLink>
          <CheckedLine hash={CONTRACT} />
        </p>
      </Results>
    </section>
  );
}
