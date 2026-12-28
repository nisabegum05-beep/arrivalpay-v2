import { useSyncExternalStore } from "react";
import { newListeners } from "./listeners.ts";
import type { RolePage } from "./route.ts";

/** Whose turn it is in the demo. The bar shows it without loading the code of the demo. */
let turn: RolePage | undefined;
const { tell, subscribe } = newListeners();

export function setTurn(who: RolePage | undefined): void {
  if (turn === who) return;
  turn = who;
  tell();
}

export const useTurn = () => useSyncExternalStore(subscribe, () => turn);
