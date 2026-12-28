import { createRequest, type PaymentRequest } from "@arrivalpay/core";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type PaymentId, PAYMENTS } from "../demo/payments.ts";
import type { DemoState } from "../demo/state.ts";
import { demoState, HASH, never, TECHNICAL_WORDS, UNIT, words } from "../testing/demo-state.ts";
import { PayScreen } from "./PayScreen.tsx";

const ADDRESS = "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7";
const requestOf = (id: PaymentId): PaymentRequest =>
  createRequest(
    { ...PAYMENTS[id].terms, recipient: ADDRESS },
    { code: "TESTUSD", issuer: ADDRESS },
  );
const balances = { family: 25n * UNIT, school: 0n, agent: 0n, student: 15n * UNIT };

function screen(id: PaymentId, more: Partial<DemoState> = {}, open = () => requestOf(id)): string {
  const state = { ...demoState({ balances }), ...more };
  const calls = { open: () => ({ id, request: open() }), pay: never, lookAgain: never };
  return renderToStaticMarkup(<PayScreen demo={{ state, ...calls }} />);
}

beforeEach(() => vi.stubGlobal("location", { href: "https://arrivalpay.example/pay" }));
afterEach(() => vi.unstubAllGlobals());

describe("the page of a payment link", () => {
  it("shows the full account and does not vouch for the name", () => {
    const html = words(screen("ticket"));
    expect(html).toContain(ADDRESS);
    expect(html).toMatch(/tram and metro .*Nobody has checked it/);
    expect(html).toContain("Transport: Monthly ticket");
  });

  it("says who pays", () => {
    expect(words(screen("new-school"))).toContain("You pay as the family");
    expect(words(screen("sim"))).toContain("You pay as the student");
  });

  it("offers no payment until it is known that nobody has paid before", () => {
    expect(words(screen("ticket"))).toContain("Looking whether somebody has already paid this.");
    expect(words(screen("ticket"))).not.toMatch(/Pay 6(?!\?)/);
  });

  it("shows what is left once it is paid, with the proof", () => {
    const actions = { ticket: { phase: "settled", hash: HASH } } as const;
    const html = screen("ticket", { actions });
    expect(html).toMatch(/<title>Paid<\/title>/);
    expect(html).toContain(HASH);
    expect(words(html)).toContain("Paid. 6 has arrived.");
  });

  it("gives a thumbs-up only for a payment that is confirmed", () => {
    const phases = ["sent", "settled"] as const;
    const [before, after] = phases.map((phase) =>
      screen("ticket", { actions: { ticket: { phase, hash: HASH } } }),
    );
    expect(before).not.toContain("thumbs-up");
    expect(after).toContain('class="doodle thumbs-up"');
  });

  it("shows why a link cannot be used", () => {
    const expired = () => {
      throw new Error("This request has expired. Ask for a new one.");
    };
    const html = words(screen("ticket", {}, expired));
    expect(html).toContain("This link cannot be paid.");
    expect(html).toContain("This request has expired.");
  });

  it("has no technical word", () => {
    expect(words(screen("ticket")).replace(ADDRESS, "")).not.toMatch(TECHNICAL_WORDS);
  });
});
