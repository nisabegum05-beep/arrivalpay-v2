import type { FamilyStep } from "../family/family-state.ts";
import "./steps.css";

const MARKS: Record<FamilyStep["mark"], string> = {
  done: "Done",
  now: "Now",
  next: "Later",
};

export function Steps({ steps }: { steps: FamilyStep[] }) {
  return (
    <ol className="steps">
      {steps.map(({ title, note, mark }, index) => (
        <li key={index} data-mark={mark} aria-current={mark === "now" ? "step" : undefined}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="13" />
            {mark === "done" && <path d="M9 17L14 22L23.5 10.5" />}
            {mark === "now" && <circle className="dot" cx="16" cy="16" r="5" />}
          </svg>
          <div>
            <span className="visually-hidden">{MARKS[mark]}: </span>
            <strong>{title}</strong>
            <span>{note}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
