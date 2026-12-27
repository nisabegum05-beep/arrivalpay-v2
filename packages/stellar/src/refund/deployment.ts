import { bytesToHex, hexToBytes32, randomHex32 } from "@arrivalpay/core";
import { Address, Operation } from "@stellar/stellar-sdk";
import type { SigningSession } from "../network/session.ts";
import type { InvocationResult } from "../network/submission.ts";
import { constructorArgs } from "./encoding.ts";
import type { ContractSetup } from "./reads.ts";

/**
 * 60 XLM, for whoever deploys and never for a family. The first contract from a Wasm also pays to
 * store the code for 180 days, which cost 40.3 XLM on Testnet. The next ones cost about 0.2 XLM.
 */
const DEPLOY_FEE_LIMIT = 600_000_000n;
/** 5 XLM. Uploading the Wasm cost 1.6 XLM. */
const UPLOAD_FEE_LIMIT = 50_000_000n;

type SetupResult = Omit<InvocationResult, "value"> & { value?: string };

/** Stores the Wasm on the network. Returns its hash, from which contracts are deployed. */
export async function uploadContractCode(
  session: SigningSession,
  wasm: Uint8Array,
): Promise<SetupResult> {
  const operation = Operation.uploadContractWasm({ wasm });
  const { value, ...result } = await session.run("upload code", operation, UPLOAD_FEE_LIMIT);
  return value === undefined ? result : { ...result, value: bytesToHex(value as Uint8Array) };
}

/** Creates a contract for one agent. Returns its id. Nothing in the setup can be changed later. */
export async function deployContract(
  session: SigningSession,
  wasmHash: string,
  setup: ContractSetup,
): Promise<SetupResult> {
  const operation = Operation.createCustomContract({
    address: new Address(session.address),
    wasmHash: hexToBytes32(wasmHash),
    salt: hexToBytes32(randomHex32()),
    constructorArgs: constructorArgs(setup),
  });
  const { value, ...result } = await session.run("deploy", operation, DEPLOY_FEE_LIMIT);
  return value === undefined ? result : { ...result, value: value as string };
}
