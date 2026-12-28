import { checkRequest } from "@arrivalpay/core";
import { describe, expect, it, vi } from "vitest";
import { SentenceError } from "./action.ts";
import { newLink, openLink, PAYMENT_IDS, PAYMENTS } from "./payments.ts";

const ISSUER = "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7";
const PAYEE = "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H";
const PAGE = "https://a.example/pay";
const asset = { code: "TESTUSD", issuer: ISSUER };
const make = (id: (typeof PAYMENT_IDS)[number]) => newLink(id, PAYEE, asset, PAGE);
const withOwn = (ticket: string) => [ticket, { ticket }, asset, PAGE] as const;

describe("the payment links of the demo", () => {
  it("knows again which of its links was opened", () => {
    const links = { ticket: make("ticket"), sim: make("sim") };
    expect(openLink(links.sim, links, asset, PAGE).id).toBe("sim");
    expect(openLink(links.ticket, links, asset, PAGE).request.recipient).toBe(PAYEE);
  });

  it("pays no link that it did not make", () => {
    expect(() => openLink(make("ticket"), { sim: make("sim") }, asset, PAGE)).toThrow(
      /not made in this demo/,
    );
  });

  it("can be paid at once, although the clock of the network is behind this one", () => {
    const { request } = openLink(...withOwn(make("ticket")));
    const networkClock = Date.now() / 1000 - 300;
    expect(() => checkRequest(request, asset, networkClock)).not.toThrow();
  });

  it("says why a link cannot be opened in a sentence that may be shown", () => {
    const open = () => openLink(`${PAGE}#pay=nothing`, {}, asset, PAGE);
    expect(open).toThrow(SentenceError);
    expect(open).toThrow(/damaged or incomplete/);
  });

  it("refuses a link after a day", () => {
    const ticket = make("ticket");
    vi.useFakeTimers({ now: Date.now() + 86_401_000 });
    expect(() => openLink(...withOwn(ticket))).toThrow(/expired/);
    vi.useRealTimers();
  });

  it("calls every seller a demo merchant", () => {
    const sellers = PAYMENT_IDS.filter((id) => id !== "support");
    for (const id of sellers) expect(PAYMENTS[id].terms.recipientName).toMatch(/^Demo merchant: /);
  });

  it("leaves something after each way", () => {
    const amount = (id: (typeof PAYMENT_IDS)[number]) => Number(PAYMENTS[id].terms.amount);
    expect(25 - amount("new-school")).toBe(20);
    expect(amount("support") - amount("ticket") - amount("sim")).toBe(5);
  });
});
