import { useEffect, useRef, useState } from "react";

type Props = {
  title: string;
  text: string;
  /** The text counts seconds. A screen reader must not read every one of them. */
  isCounting?: boolean;
};

/** What is so now. It comes in again when it changes. */
export function Sentence({ title, text, isCounting = false }: Props) {
  const [atFirst] = useState(title);
  const place = useRef<HTMLDivElement>(null);
  // The pressed button can be gone in the new situation. Then the keyboard goes on from here.
  useEffect(() => {
    if (document.activeElement === document.body) place.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <div
      key={title}
      ref={place}
      className={title === atFirst ? "sentence" : "sentence rise"}
      role="status"
      aria-live={isCounting ? "off" : undefined}
      tabIndex={-1}
    >
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
