import type { ReactNode } from "react";
import type { CardText } from "./cards.ts";
import "./stamp.css";

type Word = CardText["result"] | "Paid";

/** Every word has its own shape, so that nobody needs the colour to tell them apart. */
const FRAMES: Record<Word, ReactNode> = {
  Refused: (
    <>
      <rect x="8" y="16" width="204" height="72" rx="7" strokeWidth="7" />
      <rect x="18" y="26" width="184" height="52" rx="3" strokeWidth="2.5" />
    </>
  ),
  Approved: (
    <>
      <ellipse cx="110" cy="52" rx="103" ry="45" strokeWidth="7" />
      <ellipse cx="110" cy="52" rx="92" ry="35" strokeWidth="2.5" />
    </>
  ),
  Paid: (
    <>
      <path d="M36 14H184L212 52L184 90H36L8 52Z" strokeWidth="7" />
      <path d="M42 24H178L199 52L178 80H42L21 52Z" strokeWidth="2.5" />
    </>
  ),
};

/** A stamp as in a passport. */
export function Stamp({ word }: { word: Word }) {
  return (
    <svg className={`stamp ${word.toLowerCase()}`} viewBox="0 0 220 104" role="img">
      <title>{word}</title>
      {FRAMES[word]}
      <text x="110" y="64" textAnchor="middle">
        {word.toUpperCase()}
      </text>
    </svg>
  );
}
