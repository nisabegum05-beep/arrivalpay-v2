import { Keypair, StrKey } from "@stellar/stellar-sdk/base";
import { describe, expect, it } from "vitest";
import {
  createRequest,
  type PaymentRequest,
  previewRequest,
  readRequest,
  requestHash,
  requestLink,
} from "./request.ts";

const asset = { code: "TESTUSD", issuer: Keypair.random().publicKey() };
const page = "https://arrivalpay.example/pay";
const recipient = Keypair.random().publicKey();
const terms = {
  recipient,
  recipientName: "Tram office",
  amount: "6",
  kind: "transport",
  description: "Monthly ticket",
} as const;
const request = () => createRequest(terms, asset);
const seconds = () => Math.floor(Date.now() / 1000);

/** Reads a link in which some fields were changed, as a damaged or forged one would be. */
const readChanged = (changes: object) =>
  readRequest(requestLink({ ...request(), ...changes }, page), page, asset);

describe("a payment request", () => {
  it("comes back unchanged from its link", () => {
    const made = request();
    expect(readRequest(requestLink(made, page), page, asset)).toEqual(made);
    expect(made).toMatchObject({ ...terms, amount: "6.0000000" });
  });

  it("carries letters of any language", () => {
    const made = createRequest({ ...terms, description: "Měsíční jízdenka, öğrenci" }, asset);
    expect(readRequest(requestLink(made, page), page, asset)).toEqual(made);
  });

  const muxed = StrKey.encodeMed25519PublicKey(new Uint8Array(40).fill(7));
  const contract = StrKey.encodeContract(new Uint8Array(32).fill(7));
  it.each([
    ["another version", { version: 1 }, /another version/],
    ["another network", { network: "public" }, /another network/],
    ["another asset", { asset: "USDC" }, /another asset.*TESTUSD/],
    ["the same asset name from another issuer", { issuer: recipient }, /another asset/],
    ["an address with M", { recipient: muxed }, /starts with M/],
    ["an address with C", { recipient: contract }, /starts with C.*contract/],
    ["a damaged address", { recipient: "G".repeat(56) }, /address.*not valid/],
    ["an expired request", { expiresAt: seconds() - 1 }, /has expired/],
    ["a life of more than a day", { expiresAt: seconds() + 86_500 }, /more than 24 hours/],
    ["an unknown kind", { kind: "casino" }, /kind of payment/],
    ["no name", { recipientName: " " }, /name of the recipient/],
    ["a name that is too long", { recipientName: "x".repeat(61) }, /name of the recipient/],
    ["a name that turns the text around", { recipientName: "a\u202Eb" }, /name of the recipient/],
    ["a description with a line break", { description: "a\nb" }, /description/],
    ["zero", { amount: "0" }, /more than zero/],
    ["a negative amount", { amount: "-1" }, /amount/i],
    ["too many decimals", { amount: "1.00000001" }, /decimal/],
    ["an amount in another notation", { amount: "1e3" }, /amount/i],
    ["a very large amount", { amount: "10001" }, /10,000/],
    ["a damaged reference", { reference: "x" }, /damaged/],
  ])("refuses %s with its own sentence", (_, changes, sentence) => {
    expect(() => readChanged(changes)).toThrow(sentence);
  });

  it.each(["", "#pay=", "#pay=not-json", "#pay=null", "#pay=[]", "#other=1", "#pay=%7B%22"])(
    "says that a link ending in '%s' is damaged",
    (ending) => {
      expect(() => readRequest(page + ending, page, asset)).toThrow(/link is damaged/);
    },
  );

  it("refuses links to another site or page", () => {
    for (const other of ["https://attacker.example/pay", "https://arrivalpay.example/student"])
      expect(() => readRequest(requestLink(request(), other), page, asset)).toThrow(
        /does not lead to the ArrivalPay payment page/,
      );
    expect(() => readRequest("https://", page, asset)).toThrow(/link is damaged/);
  });
});

describe("the hash of a request", () => {
  it("stays the same, because an earlier payment is found by it", () => {
    const fixed: PaymentRequest = {
      version: 2,
      network: "testnet",
      asset: "TESTUSD",
      issuer: "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7",
      recipient: "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7",
      recipientName: "Trámvaj",
      amount: "6.0000000",
      kind: "transport",
      description: "Monthly ticket",
      expiresAt: 1_800_000_000,
      reference: "00112233445566778899",
    };
    expect(requestHash(fixed)).toBe(
      "2046ae5a7e58f3993b47f2c2748f94983f8cb0c3509f3ee709d38a70901bd589",
    );
  });

  it("changes with every field", () => {
    const made = request();
    const changes = {
      issuer: recipient,
      asset: "OTHER",
      recipient: asset.issuer,
      recipientName: "Tram",
      amount: "7.0000000",
      kind: "food",
      description: "Weekly ticket",
      expiresAt: made.expiresAt + 1,
      reference: "00000000000000000000",
    } as const;
    const hashes = Object.entries(changes).map(([field, value]) =>
      requestHash({ ...made, [field]: value }),
    );
    expect(new Set([requestHash(made), ...hashes]).size).toBe(hashes.length + 1);
  });

  it("differs for two requests with the same terms", () => {
    expect(requestHash(request())).not.toBe(requestHash(request()));
  });
});

it("shows everything a person must see before signing in one object", () => {
  const made = request();
  expect(previewRequest(made)).toEqual({
    to: { address: recipient, claimedName: "Tram office" },
    amount: "6.00",
    asset: "TESTUSD",
    purpose: { kind: "transport", label: "Transport", description: "Monthly ticket" },
    expiresAt: made.expiresAt,
  });
});
