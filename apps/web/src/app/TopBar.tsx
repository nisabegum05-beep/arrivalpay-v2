import { Link } from "./Link.tsx";
import { type Page, ROLE_PAGES, type RolePage } from "./route.ts";
import { useTurn } from "./turn.ts";
import "./top-bar.css";

const NAMES: Record<RolePage, string> = {
  family: "Family",
  school: "School",
  agency: "Agency",
  checkers: "Checkers",
  student: "Student",
};

export function TopBar({ page }: { page: Page }) {
  const turn = useTurn();
  return (
    <header className="bar">
      <Link to="/" className="brand" isCurrent={page === "home"}>
        <img src="/logo.svg" alt="" width="46" height="46" />
        ArrivalPay
      </Link>
      {page !== "home" && page !== "start" && (
        <nav className="roles" aria-label="Who you are">
          {ROLE_PAGES.map((role) => (
            <Link key={role} to={`/${role}`} isCurrent={role === page} data-role={role}>
              {NAMES[role]}
              {turn === role && role !== page && (
                <span className="turn">
                  <span className="visually-hidden"> (the next step is here)</span>
                </span>
              )}
            </Link>
          ))}
        </nav>
      )}
      <span className="network">Stellar Testnet</span>
    </header>
  );
}
