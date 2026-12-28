import { Mouse } from "../drawings/Mouse.tsx";
import "./falling-student.css";

/** Falls through a free place of the page while the page is scrolled. The place is set around it. */
export function FallingStudent() {
  return (
    <div className="shaft">
      <div className="falling-student">
        <Mouse pose="falling" />
      </div>
    </div>
  );
}
