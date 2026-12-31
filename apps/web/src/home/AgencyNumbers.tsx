import { useState } from "react";
import { MoneyJar } from "../drawings/MoneyJar.tsx";
import {
  type AgencyInput,
  agencyNumbers,
  FIRST_NUMBERS,
  LIMITS,
  wholeNumber,
} from "./agency-numbers.ts";
import { Underlined } from "./Underlined.tsx";
import "./agency-numbers.css";

const FIELDS: [name: keyof AgencyInput, label: string][] = [
  ["students", "Students"],
  ["refusedPercent", "Refused (%)"],
  ["refund", "Refund for each (€)"],
  ["readyMoney", "Ready money (€)"],
  ["sameTime", "Refused at the same time"],
  ["unpaidPercent", "Share of refunds that schools never repay (%)"],
];

const euros = (amount: number) => `€${Math.abs(amount).toLocaleString("en-US")}`;
const students = (count: number, what: string) =>
  `${count.toLocaleString("en-US")} ${what} student${count === 1 ? "" : "s"}`;

export function AgencyNumbers() {
  const [numbers, setNumbers] = useState(FIRST_NUMBERS);
  return (
    <section className="band agency-numbers" aria-labelledby="agency-numbers">
      <h2 id="agency-numbers">
        <Underlined text="What can an agency earn, and lose?" word="earn" />
      </h2>
      <p className="band-lead">
        Put in your own numbers. At our planned price, the agency gets €120 for each approved
        student.
      </p>
      <div className="agency-plan">
        <div className="card agency-fields">
          {FIELDS.map(([name, label]) => (
            <Field
              key={name}
              label={label}
              first={FIRST_NUMBERS[name]}
              largest={LIMITS[name]}
              onChange={(number) => setNumbers((before) => ({ ...before, [name]: number }))}
            />
          ))}
        </div>
        <Sums numbers={numbers} {...agencyNumbers(numbers)} />
      </div>
      <p className="soft">
        Before the agency's own costs. The contract pays a refund when the ready money covers it.
        Otherwise the debt stays on record until it does.
      </p>
    </section>
  );
}

type FieldProps = {
  label: string;
  first: number;
  largest: number;
  onChange: (number: number) => void;
};
/** Keeps the text as it is typed, so that a field can be empty for a moment. */
function Field({ label, first, largest, onChange }: FieldProps) {
  const [text, setText] = useState(String(first));
  return (
    <label>
      <span>{label}</span>
      <input
        value={text}
        inputMode="numeric"
        autoComplete="off"
        onChange={({ target }) => {
          setText(target.value);
          onChange(wholeNumber(target.value, largest));
        }}
        onBlur={() => setText(String(wholeNumber(text, largest)))}
      />
    </label>
  );
}

type SumsProps = { numbers: AgencyInput } & ReturnType<typeof agencyNumbers>;
export function Sums({ numbers, breakEven, left, ...sums }: SumsProps) {
  const rows = [
    [`It earns from ${students(sums.approved, "approved")}`, sums.earns],
    [`It pays first for ${students(sums.refused, "refused")}`, sums.advanced],
    [`Schools never repay, at your ${numbers.unpaidPercent}%`, sums.lost],
  ] as const;
  const { readyMoney } = numbers;
  /** The part of the ready money that is there again when the schools have repaid. */
  const stillReady = readyMoney === 0 ? 0 : (readyMoney - sums.lost) / readyMoney;
  return (
    <div className="agency-sums">
      <dl>
        {rows.map(([what, amount]) => (
          <div key={what}>
            <dt>{what}</dt> <dd>{euros(amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="agency-result">
        <MoneyJar mood={left < 0 ? "worried" : "happy"} level={stillReady} />
        <output className={left < 0 ? "agency-loses" : undefined}>
          The agency {left < 0 ? "loses" : "keeps"} <strong>{euros(left)}</strong>
        </output>
      </div>
      <p>
        {breakEven === undefined
          ? "With these numbers, it can't lose more than it earns."
          : `It breaks even when schools repay ${toRepay(breakEven)}% of the refunds.`}
      </p>
      <p>
        Paid at once: {sums.paidAtOnce.toLocaleString("en-US")} · Waiting:{" "}
        {sums.waiting.toLocaleString("en-US")}
        {sums.waiting > 0 && `, and ${euros(sums.debt)} stays on record as a debt`}
      </p>
    </div>
  );
}

const toRepay = (breakEven: number) => Number((100 - breakEven).toFixed(1));
