import { type CSSProperties, Fragment, type ReactNode, useRef } from "react";
import { useSeen } from "./use-seen.ts";
import "./pouring.css";

type Props = {
  text: string;
  /** What falls last, such as a word with a line under it. */
  end?: ReactNode;
};

/** The words fall into their places one after the other, as soon as the text is seen. */
export function Pouring({ text, end }: Props) {
  const place = useRef<HTMLSpanElement>(null);
  const isSeen = useSeen(place);
  const words: ReactNode[] = text.split(" ");
  if (end) words.push(end);
  return (
    <span className="pouring" data-seen={isSeen} ref={place}>
      {words.map((word, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <span className="pours" style={{ "--index": index } as CSSProperties}>
            {word}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
