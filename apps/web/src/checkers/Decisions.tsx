import type { VisaList } from "@arrivalpay/core";
import type { Example } from "../demo/examples.ts";
import { dayOf } from "../ui/date.ts";

type Props = { example: Example; list: VisaList | null };

/** What the visa office has published, as a sheet of paper. */
export function Decisions({ example, list }: Props) {
  const { office, number: own } = example;
  if (!list)
    return (
      <div className="decisions later" data-is-out="false">
        <p className="soft">The visa office publishes its next list after the school has signed.</p>
      </div>
    );
  return (
    <article className="decisions later" data-is-out="true" aria-label="The list">
      <header>
        <strong>{office.name}</strong>
        <span>Decisions of {dayOf(list.data.start)}</span>
      </header>
      <table>
        <thead className="visually-hidden">
          <tr>
            <th>Application</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          {list.rows.map(({ number, result }) => (
            <tr key={number} data-own={number === own}>
              <td>{number}</td>
              <td data-result={result}>{result}</td>
              <td>{number === own && "The student in this demo"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="soft">
        Every checker confirms this fingerprint of the list:
        <span className="address">{list.id}</span>
      </footer>
    </article>
  );
}
