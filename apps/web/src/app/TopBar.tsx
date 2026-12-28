import { Link } from "./Link.tsx";
import type { Page } from "./route.ts";
import "./top-bar.css";

/** Everyone in the story has a page. Those without an address are not built yet. */
const ROLES: { name: string; to?: string; page?: Page }[] = [
  { name: "Family", to: "/family", page: "family" },
  { name: "School" },
  { name: "Agency" },
  { name: "Checkers" },
  { name: "Student" },
];

export function TopBar({ page }: { page: Page }) {
  return (
    <header className="bar">
      <Link to="/" className="brand" isCurrent={page === "home"}>
        <img src="/logo.svg" alt="" width="46" height="46" />
        ArrivalPay
      </Link>
      {page !== "home" && (
        <nav className="roles" aria-label="Who you are">
          {ROLES.map(({ name, to, page: own }) =>
            to ? (
              <Link key={name} to={to} isCurrent={own === page}>
                {name}
              </Link>
            ) : (
              <span key={name} title="Comes next">
                {name}
              </span>
            ),
          )}
        </nav>
      )}
      <span className="network">Stellar Testnet</span>
    </header>
  );
}
