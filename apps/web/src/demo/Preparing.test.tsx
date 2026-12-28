import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { demoState, HASH, never, signed, words } from "../testing/demo-state.ts";
import { Preparing } from "./Preparing.tsx";
import type { DemoState, SetupStepId } from "./state.ts";

function screen(done: SetupStepId[], more: Partial<DemoState> = {}): string {
  const log = done.map((id) => ({ id, hash: HASH }));
  const state: DemoState = { ...demoState(), setup: { phase: "running" }, log, ...more };
  return renderToStaticMarkup(<Preparing demo={{ state, setUp: never }} />);
}
const marks = (html: string) => [...html.matchAll(/data-mark="(\w+)"/g)].map(([, mark]) => mark);

it("marks what is done and what happens now", () => {
  expect(marks(screen(["accounts", "token"]))).toEqual(["done", "done", "now", "next", "next"]);
});

it("shows the wallet and the agency at work at the same time, and says that the wallet asks", () => {
  const html = screen(["accounts", "token", "contract"], {
    wallet: signed.family,
    actions: { wallet: { phase: "signing", fee: "0.01" }, deposit: { phase: "sent", hash: HASH } },
  });
  expect(marks(html)).toEqual(["done", "done", "done", "now", "now", "next"]);
  expect(words(html)).toContain("Your wallet is asking you to sign.");
});

it("says what went wrong and offers another try", () => {
  const html = words(screen([], { setup: { phase: "failed", message: "Friendbot is busy." } }));
  expect(html).toContain("Friendbot is busy.");
  expect(html).toContain("Try again");
  expect(words(screen([]))).not.toContain("Try again");
});

it("looks for the last transaction after a reload, and does not list the steps again", () => {
  const html = screen(["accounts", "token", "contract", "deposit", "limit"], { earlier: HASH });
  expect(words(html)).toContain("Welcome back");
  expect(words(html)).toContain("Nothing new is sent until it is known.");
  expect(html).toContain(`/tx/${HASH}`);
  expect(marks(html)).toEqual([]);
});
