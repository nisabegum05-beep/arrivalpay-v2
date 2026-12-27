import {
  Account,
  Address,
  Keypair,
  type Operation,
  scValToNative,
  SorobanDataBuilder,
  type Transaction,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { vi } from "vitest";
import type { PreparedInvocation } from "../../src/network/invocations.ts";
import { sorobanServer } from "../../src/network/rpc.ts";
import { network } from "../../src/network/testnet.ts";

type Sent = { status: string } | Error;
type Found = { status: string; closeTime?: number; value?: xdr.ScVal; fee?: bigint } | Error;
type Simulation = {
  value?: xdr.ScVal;
  fee?: string;
  error?: string;
  /** Who must sign: `source` is the sender of the transaction. */
  signer?: "source" | "other";
  archived?: boolean;
};
export type Call = { contract: string; method: string; args: unknown[] };

export function callIn(transactionXdr: string): Call {
  const transaction = TransactionBuilder.fromXDR(transactionXdr, network.passphrase) as Transaction;
  return callOf(transaction);
}

function callOf(transaction: Transaction): Call {
  const operation = transaction.operations[0] as Operation.InvokeHostFunction;
  if (operation.func.type !== "hostFunctionTypeInvokeContract")
    return { contract: "", method: operation.func.type, args: [] };
  const { contractAddress, functionName, args } = operation.func.value;
  const contract = scValToNative(xdr.ScVal.scvAddress(contractAddress)) as string;
  return {
    contract,
    method: String(functionName),
    args: args.map((arg) => scValToNative(arg) as unknown),
  };
}

function simulated(answer: Simulation) {
  if (answer.error !== undefined) return { _parsed: true, error: answer.error };
  const plain = new SorobanDataBuilder().setResourceFee(answer.fee ?? "1000").build();
  const ext = xdr.SorobanTransactionDataExt.resourceExt(
    new xdr.SorobanResourcesExtV0({ archivedSorobanEntries: [0] }),
  );
  const data = answer.archived ? new xdr.SorobanTransactionData({ ...plain, ext }) : plain;
  return {
    _parsed: true,
    transactionData: new SorobanDataBuilder(data),
    minResourceFee: answer.fee ?? "1000",
    result: {
      auth: [authEntry(answer.signer ?? "source")],
      retval: answer.value ?? xdr.ScVal.scvVoid(),
    },
  };
}

function authEntry(signer: "source" | "other") {
  const someone = new Address(Keypair.random().publicKey()).toScAddress();
  const invocation = new xdr.InvokeContractArgs({
    contractAddress: someone,
    functionName: "fixture",
    args: [],
  });
  return new xdr.SorobanAuthorizationEntry({
    credentials:
      signer === "source"
        ? xdr.SorobanCredentials.sorobanCredentialsSourceAccount()
        : xdr.SorobanCredentials.sorobanCredentialsAddress(
            new xdr.SorobanAddressCredentials({
              address: someone,
              nonce: 1n,
              signatureExpirationLedger: 0,
              signature: xdr.ScVal.scvVoid(),
            }),
          ),
    rootInvocation: new xdr.SorobanAuthorizedInvocation({
      function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(invocation),
      subInvocations: [],
    }),
  });
}

/** Stands in for the network. Every list is used up in order and its last answer repeats. */
export function fakeRpc(answers: {
  simulate?: (call: Call) => Simulation;
  sent?: Sent[];
  found?: Found[];
  passphrase?: string;
}) {
  const next = <T>(list: T[]): T => (list.length > 1 ? list.shift()! : list[0]!);
  const sent = answers.sent ?? [{ status: "PENDING" }];
  const found = answers.found ?? [{ status: "SUCCESS" }];
  vi.spyOn(sorobanServer, "getNetwork").mockResolvedValue({
    passphrase: answers.passphrase ?? network.passphrase,
  } as never);
  vi.spyOn(sorobanServer, "getAccount").mockImplementation((address) =>
    Promise.resolve(new Account(address, "100")),
  );
  const simulate = vi
    .spyOn(sorobanServer, "simulateTransaction")
    .mockImplementation((transaction) => {
      const answer = answers.simulate?.(callOf(transaction as Transaction)) ?? {};
      return Promise.resolve(simulated(answer) as never);
    });
  const send = vi.spyOn(sorobanServer, "sendTransaction").mockImplementation(() => {
    const answer = next(sent);
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer as never);
  });
  const look = vi.spyOn(sorobanServer, "getTransaction").mockImplementation(() => {
    const answer = next(found);
    if (answer instanceof Error) return Promise.reject(answer);
    const closeTime = answer.closeTime ?? Math.floor(Date.now() / 1000);
    return Promise.resolve({
      status: answer.status,
      // The server sends these as text although the SDK types say number.
      latestLedgerCloseTime: String(closeTime),
      oldestLedgerCloseTime: String(closeTime - 86_400),
      resultXdr: { feeCharged: answer.fee ?? 1234n },
      returnValue: answer.value,
    } as never);
  });
  return { simulate, send, look };
}

/** Lets the wallet sign whatever it is given and remembers it. */
export function testSigner(key = Keypair.random()) {
  const signed: PreparedInvocation[] = [];
  const sign = (prepared: PreparedInvocation) => {
    signed.push(prepared);
    const transaction = TransactionBuilder.fromXDR(prepared.xdr, network.passphrase);
    transaction.sign(key);
    return Promise.resolve(transaction.toXDR());
  };
  return { address: key.publicKey(), sign, signed };
}
