import { parseRefundFile } from "@arrivalpay/core";
import {
  type CallResult,
  invocationStatus,
  RefundClient,
  type Signer,
  STANDARD_TIMES,
} from "@arrivalpay/stellar";
import { createWorlds, SetupError, tokenOf } from "@arrivalpay/test-world";
import deployment from "../../../../config/deployments.testnet.json" with { type: "json" };
import { type ActionState, runAction, sentenceOf } from "./action.ts";
import { pause, resultOf } from "./earlier.ts";
import type { Example } from "./examples.ts";
import { type Facts, haveChanged, readFacts } from "./facts.ts";
import { type Checker, type Person, secretsOf, signersOf } from "./people.ts";
import { newFileText } from "./new-file.ts";
import { type DemoState, hasHappened, type SetupStepId } from "./state.ts";
import { openTransactions, type SavedDemo, saveDemo } from "./storage.ts";
import { PROMISED, READY_MONEY, SCHOOL_LIMIT } from "./terms.ts";
import { trackedSigner } from "./tracked-signer.ts";

const LOOK_AGAIN_MS = 1_500;
const MAX_LOOKS = 8;

type Call = (client: RefundClient) => Promise<CallResult<unknown>>;

/**
 * One visitor's demo on Testnet: its accounts, its contract and what the chain says about them.
 * It holds no money rules. Those are in the contract and in the packages.
 */
export class Demo {
  state: DemoState;
  readonly #tell: () => void;
  readonly #open = openTransactions();
  readonly #clients = new Map<Person, RefundClient>();
  readonly #running = new Map<Person, string>();
  #saved: SavedDemo | undefined;
  #signers: Record<Person, Signer> | undefined;
  #isStopped = false;

  /** `saved` is what the tab kept of this demo before a reload. */
  constructor(example: Example, tell: () => void, saved?: SavedDemo) {
    this.#tell = tell;
    this.state = { example, setup: { phase: "running" }, actions: {}, log: saved?.log ?? [] };
    if (saved) this.#use(saved);
  }

  /** Another demo takes its place. What is still on its way is no longer shown or saved. */
  stop(): void {
    this.#isStopped = true;
  }

  /** Makes everything that is missing. After a reload it first looks up what was sent before. */
  async setUp(): Promise<void> {
    this.#update({ setup: { phase: "running" } });
    try {
      if (this.#saved) await this.#resolveEarlier();
      else await this.#createWorld();
      if (this.#isStopped) return;
      await this.#refresh();
      await this.#prepareAgency();
      this.#update({ setup: { phase: "ready" } });
    } catch (error) {
      const message = error instanceof SetupError ? error.message : sentenceOf(error);
      this.#update({ setup: { phase: "failed", message } });
    }
  }

  /** The school promises what the file of the family says. */
  sign(): Promise<ActionState> {
    return this.#act("sign", "school", (client) => client.signPromise(this.#fileForSchool()));
  }

  confirm(checker: Checker): Promise<ActionState> {
    return this.#act(checker, checker, (client) => client.confirmList(this.#list().data));
  }

  /** The family proves the decision. A refusal pays it from the ready money. */
  claim(): Promise<ActionState> {
    return this.#act("claim", "family", (client) => client.settle(this.#file(), this.#list()));
  }

  /** The family says that the refund came by bank, and closes the promise. */
  release(): Promise<ActionState> {
    return this.#act("release", "family", (client) => client.release(this.#file(), PROMISED));
  }

  repay(): Promise<ActionState> {
    return this.#act("repay", "school", (client) => client.pay(this.#file()));
  }

  /** Asks for the result of a transaction that was not known. Sends nothing. */
  async lookAgain(who: Person): Promise<void> {
    const open = this.#open.of(this.#signers![who].address);
    if (open) await this.#act(open.id, who, () => invocationStatus(open.hash, open.expiresAt));
  }

  async #createWorld(): Promise<void> {
    const { example } = this.state;
    this.#update({ log: [] });
    const plan = { visitor: { times: STANDARD_TIMES, familyStartsWith: example.familyStartsWith } };
    const { asset, worlds } = await createWorlds(deployment.wasmHash, plan, (step, { hash }) =>
      this.#log(step, hash),
    );
    const { contract } = worlds.visitor;
    const secrets = secretsOf(worlds.visitor);
    this.#use({ version: 1, example: example.id, contract, asset, secrets, log: this.state.log });
  }

  async #prepareAgency(): Promise<void> {
    const { reserve, school } = this.state.facts!;
    const isMissing = (step: SetupStepId, value: bigint) =>
      value === 0n && !hasHappened(this.state, step);
    if (isMissing("deposit", reserve))
      await this.#prepare("deposit", (agency) => agency.deposit(READY_MONEY));
    if (isMissing("limit", school.limit))
      await this.#prepare("limit", (agency) =>
        agency.setLimit(this.#signers!.school.address, SCHOOL_LIMIT),
      );
  }

  async #prepare(step: SetupStepId, call: Call): Promise<void> {
    const state = await this.#act(step, "agent", call);
    if (state.phase === "failed" || state.phase === "unknown") throw new SetupError(state.message);
  }

  /** One action of one person at a time. The buttons ask the same, but two clicks can be faster. */
  async #act(id: string, who: Person, call: Call): Promise<ActionState> {
    if (this.#running.has(who)) return this.state.actions[id] ?? { phase: "idle" };
    this.#running.set(who, id);
    const client = this.#client(who);
    const { address } = client.session;
    const before = this.state.facts;
    const state = await runAction(
      () => call(client),
      // Settled for the screen only when the new balances were read, too.
      (now) => this.#show(id, now.phase === "settled" ? { phase: "sent", hash: now.hash } : now),
      () => this.#open.of(address)?.hash,
    );
    const isKnown = state.phase === "settled" || (state.phase === "failed" && state.hash);
    if (isKnown || !client.session.unresolved) this.#open.forget(address);
    if (state.phase === "settled") {
      this.#log(id, state.hash);
      await this.#refreshUntilChanged(before);
    }
    this.#show(id, state);
    this.#running.delete(who);
    return state;
  }

  async #refresh(): Promise<void> {
    const { contract, asset, file } = this.#saved!;
    const { family, school, agent } = this.#signers!;
    const facts = await readFacts({
      contract,
      token: tokenOf(asset),
      times: STANDARD_TIMES,
      addresses: { family: family.address, school: school.address, agent: agent.address },
      example: this.state.example,
      file: file === undefined ? undefined : this.#file(),
    });
    this.#update({ facts });
  }

  /** The server that reads can be a moment behind the one that confirmed. */
  async #refreshUntilChanged(before: Facts | undefined): Promise<void> {
    for (let look = 1; look <= MAX_LOOKS; look++) {
      await this.#refresh().catch(() => undefined);
      if (haveChanged(before, this.state.facts)) return;
      await pause(LOOK_AGAIN_MS);
    }
  }

  async #resolveEarlier(): Promise<void> {
    for (const { address } of Object.values(this.#signers!)) {
      const open = this.#open.of(address);
      if (!open) continue;
      this.#update({ earlier: open.hash });
      const { state } = await resultOf(open);
      if (state === "confirmed") this.#log(open.id, open.hash);
      this.#open.forget(address);
    }
    this.#update({ earlier: undefined });
  }

  #client(who: Person): RefundClient {
    const known = this.#clients.get(who);
    if (known) return known;
    const currentAction = () => this.#running.get(who)!;
    const signer = trackedSigner(
      this.#signers![who],
      (state) => this.#show(currentAction(), state),
      this.#open,
      currentAction,
    );
    const client = new RefundClient(this.#saved!.contract, signer, this.#open.of(signer.address));
    this.#clients.set(who, client);
    return client;
  }

  /** Written once and kept: the same file is used for a second try. */
  #fileForSchool() {
    const { contract, file } = this.#saved!;
    const { school, family } = this.#signers!;
    if (file === undefined)
      this.#save({
        file: newFileText(this.state.example, contract, school.address, family.address),
      });
    return this.#file();
  }

  #file() {
    return parseRefundFile(this.#saved!.file!);
  }

  #list() {
    return this.state.facts!.list!;
  }

  #log(id: string, hash: string): void {
    const log = [...this.state.log, { id, hash }];
    this.#update({ log });
    if (this.#saved) this.#save({ log });
  }

  #use(saved: SavedDemo): void {
    this.#signers = signersOf(saved.secrets);
    this.#save(saved);
  }

  #save(change: Partial<SavedDemo>): void {
    if (this.#isStopped) return;
    this.#saved = { ...this.#saved!, ...change };
    saveDemo(this.#saved);
  }

  #show(id: string, state: ActionState): void {
    this.#update({ actions: { ...this.state.actions, [id]: state } });
  }

  #update(change: Partial<DemoState>): void {
    if (this.#isStopped) return;
    this.state = { ...this.state, ...change };
    this.#tell();
  }
}
