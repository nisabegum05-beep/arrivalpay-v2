import { Keypair } from "@stellar/stellar-sdk/base";
import { expect, it } from "vitest";
import { parsePlaces } from "./places.ts";
import { createRequest, previewRequest } from "./request.ts";

const seller = { id: "ferry", name: "Ferry", kind: "transport", description: "Pass", amount: "3" };
const settings = (changes: object = {}, place: object = {}) => ({
  paymentPage: "https://arrivalpay.example/pay",
  places: [{ id: "testville", name: "Testville", sellers: [{ ...seller, ...changes }], ...place }],
});

it("adds a new city and a new seller through settings alone", () => {
  const { places } = parsePlaces(settings());
  const { name, kind, description, amount } = places[0]!.sellers[0]!;
  const asset = { code: "TESTUSD", issuer: Keypair.random().publicKey() };
  const recipient = Keypair.random().publicKey();
  const request = createRequest(
    { recipient, recipientName: name, kind, description, amount },
    asset,
  );
  expect(previewRequest(request)).toMatchObject({
    to: { address: recipient, claimedName: "Ferry" },
    amount: "3.00",
    purpose: { label: "Transport", description: "Pass" },
  });
});

it.each([
  ["an unknown kind", settings({ kind: "casino" }), /testville.*ferry.*kind of payment/],
  ["a wrong amount", settings({ amount: "3,5" }), /testville.*ferry.*amount/i],
  ["no description", settings({ description: undefined }), /testville.*ferry.*description/],
  ["a repeated seller", settings({}, { sellers: [seller, seller] }), /testville.*ferry.*twice/],
  ["no list of sellers", settings({}, { sellers: undefined }), /testville.*sellers/],
  ["no page", { ...settings(), paymentPage: "http://arrivalpay.example/pay" }, /paymentPage/],
  ["no places", {}, /paymentPage|places/],
])("names the wrong entry when it has %s", (_, value, sentence) => {
  expect(() => parsePlaces(value)).toThrow(sentence);
});
