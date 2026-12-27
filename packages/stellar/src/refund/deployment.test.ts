import { TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { afterEach, expect, it, vi } from "vitest";
import { fakeRpc, testSigner } from "../../test/fixtures/fake-rpc.ts";
import { address, AGENT, bytes, CHECKERS, CONTRACT, TOKEN } from "../../test/fixtures/refund.ts";
import { SigningSession } from "../network/session.ts";
import { network } from "../network/testnet.ts";
import { deployContract, uploadContractCode } from "./deployment.ts";

afterEach(() => vi.restoreAllMocks());
const HASH = "cd".repeat(32);
const SETUP = {
  token: TOKEN,
  agent: AGENT,
  checkers: CHECKERS,
  times: {
    claimWindow: 15,
    lateFeeBps: 100,
    lateGrace: 15,
    maxListPeriod: 10,
    termMax: 3600,
    termMin: 15,
    withdrawNotice: 20,
    withdrawWindow: 600,
  },
};
const answer = (value: xdr.ScVal, fee: string) =>
  fakeRpc({ simulate: () => ({ value, fee }), found: [{ status: "SUCCESS", value }] });

it("deploys with its own fee limit of 60 XLM, above the one for daily calls", async () => {
  answer(address(CONTRACT), "400000000");
  const signer = testSigner();
  const result = await deployContract(new SigningSession(signer), HASH, SETUP);
  expect(result).toMatchObject({ state: "confirmed", value: CONTRACT });
  const { operations } = TransactionBuilder.fromXDR(signer.signed[0]!.xdr, network.passphrase);
  expect(operations[0]?.type).toBe("invokeHostFunction");

  answer(address(CONTRACT), "600000000");
  const refused = deployContract(new SigningSession(testSigner()), HASH, SETUP);
  await expect(refused).rejects.toThrow(/60\.00 XLM/);
});

it("uploads the code with its own limit of 5 XLM and returns the hash", async () => {
  answer(bytes(HASH), "16000000");
  const upload = () => uploadContractCode(new SigningSession(testSigner()), new Uint8Array(8));
  expect((await upload()).value).toBe(HASH);
  answer(bytes(HASH), "50000000");
  await expect(upload()).rejects.toThrow(/5\.00 XLM/);
});
