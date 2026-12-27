import {
  bytesToHex,
  merkleProof,
  type RefundFile,
  resultFor,
  sourceId,
  type VisaList,
  type VisaListData,
} from "@arrivalpay/core";
import { Contract, type xdr } from "@stellar/stellar-sdk";
import { SorobanError } from "../errors/contract-error.ts";
import { type SentTransaction, type Signer, SigningSession } from "../network/session.ts";
import type { InvocationResult } from "../network/submission.ts";
import { address, amount, bytes32, list as listOf, seconds, text, visaResult } from "./encoding.ts";
import { checkFamilyAccount } from "./family-account.ts";
import { type PromiseKey, type PromiseStatus, readSetup, readTokenAsset } from "./reads.ts";

export type CallResult<T = void> = Omit<InvocationResult, "value"> & { value?: T };

/**
 * The calls that change something in one contract, sent by one account. docs/CONTRACT.md says who
 * may make which call. Each one is simulated first and throws a readable error if it would fail.
 */
export class RefundClient {
  readonly contractId: string;
  readonly session: SigningSession;

  constructor(contractId: string, signer: Signer, unresolved?: SentTransaction) {
    this.contractId = contractId;
    this.session = new SigningSession(signer, unresolved);
  }

  /** Agent: how much the open promises of a school may add up to. */
  setLimit(school: string, limit: bigint): Promise<CallResult> {
    return this.#send("set_limit", [address(school), amount(limit)]);
  }

  /** Agent: adds money to the reserve. The contract has no call for it, only its token balance. */
  async deposit(units: bigint): Promise<CallResult> {
    const { token } = await readSetup(this.contractId);
    const args = [address(this.session.address), address(this.contractId), amount(units)];
    return this.#send("transfer", args, token);
  }

  /** Agent: starts the waiting time for taking money out. Replaces an earlier announcement. */
  announceWithdraw(units: bigint): Promise<CallResult> {
    return this.#send("announce_withdraw", [amount(units)]);
  }

  /** Agent: takes out announced money after the waiting time. */
  withdraw(units: bigint): Promise<CallResult> {
    return this.#send("withdraw", [amount(units)]);
  }

  /** School: promises exactly what the family's file says, after checking the family's account. */
  async signPromise(file: RefundFile): Promise<CallResult> {
    this.#checkContract(file);
    if (file.school !== this.session.address)
      throw new SorobanError("WRONG_FILE", "Only the school in the refund file can sign it.");
    const { token, agent } = await readSetup(this.contractId);
    const asset = await readTokenAsset(token);
    const { school, family, contract } = file;
    const rules = { contract, school, agent, token, asset, amount: file.amount };
    await checkFamilyAccount(family, rules);
    return this.#send("promise", [
      address(school),
      bytes32(sourceId(file.office)),
      bytes32(file.code),
      address(family),
      amount(file.amount),
      seconds(file.termEnd),
    ]);
  }

  /** Checker: confirms the fingerprint of a published list. Returns the list id. */
  async confirmList(data: VisaListData): Promise<CallResult<string>> {
    const result = await this.#send("confirm_list", [
      address(this.session.address),
      bytes32(data.source),
      bytes32(data.fileSha256),
      bytes32(data.root),
      seconds(data.start),
      seconds(data.end),
    ]);
    return decoded(result, (value) => bytesToHex(value as Uint8Array));
  }

  /**
   * Anyone with the file: proves the decision in a confirmed list. A refusal pays the family.
   * This publishes the application number. An application that is not listed is never sent.
   */
  async settle(file: RefundFile, list: VisaList): Promise<CallResult<PromiseStatus>> {
    this.#checkContract(file);
    const result = resultFor(list, file.number);
    if (result === "NotListed")
      throw new SorobanError(
        "NOT_LISTED",
        "This application is not in this list. That is not a refusal. Wait for the list that has it.",
      );
    const proof = merkleProof(list.data.source, list.rows, file.number);
    const sent = await this.#send("settle", [
      address(file.school),
      bytes32(file.code),
      text(file.number),
      bytes32(file.salt),
      visaResult(result),
      bytes32(list.id),
      listOf(proof.map(bytes32)),
    ]);
    return decoded(sent, (value) => (value as [PromiseStatus])[0]);
  }

  /**
   * Anyone, usually the school: pays what is owed. The amount, with a late fee if there is one, is
   * in `expected` when the wallet is asked, and is returned.
   */
  async pay({ school, code }: PromiseKey): Promise<CallResult<bigint>> {
    const args = [address(this.session.address), address(school), bytes32(code)];
    return decoded(await this.#send("pay", args), (value) => value as bigint);
  }

  /** Family: closes a promise that was paid outside the contract. */
  release({ school, code }: PromiseKey, units: bigint): Promise<CallResult> {
    return this.#send("release", [address(school), bytes32(code), amount(units)]);
  }

  /** Anyone: closes a promise when a refusal can no longer be proven. */
  expire({ school, code }: PromiseKey): Promise<CallResult> {
    return this.#send("expire", [address(school), bytes32(code)]);
  }

  async #send(
    method: string,
    args: xdr.ScVal[],
    contract = this.contractId,
  ): Promise<CallResult<never>> {
    const operation = new Contract(contract).call(method, ...args);
    return (await this.session.run(method, operation)) as CallResult<never>;
  }

  #checkContract(file: RefundFile): void {
    if (file.contract !== this.contractId)
      throw new SorobanError("WRONG_FILE", "The refund file belongs to another contract.");
  }
}

/** Only a confirmed call has a value. */
function decoded<T>(result: InvocationResult, read: (value: unknown) => T): CallResult<T> {
  const { value, ...rest } = result;
  return value === undefined ? rest : { ...rest, value: read(value) };
}
