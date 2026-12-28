import { shown } from "../ui/amount.ts";

type Props = { limit: bigint; openTotal: bigint; owed: bigint };

/** What the agency lets each school promise. This demo has one school. */
export function Schools({ limit, openTotal, owed }: Props) {
  return (
    <table className="schools later">
      <thead>
        <tr>
          <th scope="col">School</th>
          <th scope="col">Its limit</th>
          <th scope="col">In use</th>
          <th scope="col">Owes you</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Demo school</th>
          <td>{shown(limit)}</td>
          <td>{shown(openTotal)}</td>
          <td data-owes={owed > 0n}>{shown(owed)}</td>
        </tr>
      </tbody>
    </table>
  );
}
