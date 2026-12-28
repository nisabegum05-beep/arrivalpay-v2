import { Link } from "../app/Link.tsx";
import { Purse } from "../drawings/Purse.tsx";
import "../ui/button.css";
import "./wallet-link.css";

/** The way in for a visitor with an own wallet. Never the main button, because nobody needs one. */
export function WalletLink() {
  return (
    <Link to="/start" className="button second wallet-link">
      <Purse isConnected={false} />
      Use your own wallet
    </Link>
  );
}
