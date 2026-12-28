import type { RefObject } from "react";
import "./money.css";

export type MoneyView = {
  before: string;
  /** Missing when nothing is open or the money was already used. */
  after?: string;
  note?: string;
  /** False while `after` is only a promise. */
  hasArrived: boolean;
};

type Props = {
  view: MoneyView;
  /** Where the money lands. */
  place: RefObject<HTMLElement | null>;
  isLanding: boolean;
};

/** "0 → 25". The second number is only drawn in outline until the money is really there. */
export function Money({ view, place, isLanding }: Props) {
  const { before, after, note, hasArrived } = view;
  return (
    <div className={isLanding ? "money lands" : "money"} data-arrived={hasArrived}>
      <p>
        <strong>{before}</strong>
        <span className="soft">{hasArrived ? "you had" : "you have"}</span>
      </p>
      {after && (
        <>
          <svg viewBox="0 0 60 30" role="img" aria-label="to">
            <path d="M4 17C18 12 34 13 52 15M39 5C44 9 49 13 53 15C48 18 43 22 40 26" />
          </svg>
          <p className="after">
            <strong ref={place}>{after}</strong>
            <span className="soft">{note}</span>
            <Burst />
          </p>
        </>
      )}
    </div>
  );
}

/** Short lines around the number at the moment the money lands. */
function Burst() {
  return (
    <svg className="burst" viewBox="-50 -50 100 100" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => (
        <path key={index} d="M0 -38V-48" transform={`rotate(${index * 36 + 8})`} />
      ))}
    </svg>
  );
}
