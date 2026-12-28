import type { ReactNode } from "react";
import { PaperPlane } from "./PaperPlane.tsx";
import "./button.css";

type Props = {
  onPress: () => void;
  kind?: "main" | "second" | "small";
  /** What is happening now. The button keeps its place and its focus, but cannot be pressed. */
  progress?: string;
  children: ReactNode;
};

export function Button({ onPress, kind = "main", progress, children }: Props) {
  const isBusy = progress !== undefined;
  return (
    <button
      type="button"
      className={`button ${kind}`}
      aria-disabled={isBusy}
      onClick={() => !isBusy && onPress()}
    >
      {isBusy && <PaperPlane />}
      <span role="status">{progress ?? children}</span>
    </button>
  );
}
