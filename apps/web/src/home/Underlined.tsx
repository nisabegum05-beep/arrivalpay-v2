import "./underlined.css";

type Props = {
  text: string;
  /** The part of the text that gets the line. */
  word: string;
};

/** A headline with a line under one word. A hand draws it while the headline comes into the window. */
export function Underlined({ text, word }: Props) {
  const [before, after] = text.split(word);
  return (
    <>
      {before}
      <span className="underlined">
        {word}
        <svg viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M5 15C52 6 98 4 140 8C176 11 208 9 235 5C190 12 128 14 74 20" pathLength="1" />
        </svg>
      </span>
      {after}
    </>
  );
}
