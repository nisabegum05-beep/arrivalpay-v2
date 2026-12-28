import type { PaymentRequest } from "@arrivalpay/core";
import { invocationStatus, payRequest, RefundClient } from "@arrivalpay/stellar";
import { tokenOf } from "@arrivalpay/test-world";
import type { FamilyAction } from "../family/family-state.ts";
import { type ActionState, runAction, SentenceError, sentenceOf } from "./action.ts";
import { pause, resultOf } from "./earlier.ts";
import type { Example } from "./examples.ts";
import { type Facts, haveChanged, isPrepared, readFacts } from "./facts.ts";
import { Kept } from "./kept.ts";
import { networkTime } from "./network-time.ts";
import { newDemo } from "./new-demo.ts";
import { type PaymentId, PAYMENTS } from "./payments.ts";
import type { Checker, Person } from "./people.ts";
import { type Call, type Do, openAccount, prepare } from "./prepare.ts";
import { type ActionId, type DemoState, hasHappened } from "./state.ts";
import { entryOf, type LogEntry, openTransactions, type SavedDemo } from "./storage.ts";
import { PROMISED, TO_TAKE_OUT } from "./terms.ts";
import { trackedSigner } from "./tracked-signer.ts";

const LOOK_AGAIN_MS = 1_500;
const MAX_LOOKS = 8;

type Origin = {
  /** The address of the visitor's wallet, when it takes the place of the family. */
  wallet?: string;
  /** What the tab kept of this demo before a reload. */
  saved?: SavedDemo;
};

/**
 * One visitor's demo on Testnet: its accounts, its contract and what the chain says about them.
 * It holds no money rules. Those are in the contract and in the packages.
 */
export class Demo {
  state: DemoState;
  readonly #tell: () => void;
  readonly #open = openTransactions();
  readonly #clients = new Map<Person, RefundClient>();
  readonly #running = new Map<Person, ActionId>();
  #kept: Kept | undefined;
  #isStopped = false;

  constructor(example: Example, tell: () => void, { wallet, saved }: Origin) {
    this.#tell = tell;
    const setup = { phase: "running" } as const;
    this.state = { example, wallet, setup, actions: {}, log: saved?.log ?? [] };
    if (saved) this.#kept = new Kept(saved);
  }

  /** Another demo takes its place. What is still on its way is no longer shown or saved. */
  stop(): void {
    this.#isStopped = true;
    this.#kept?.end();
  }

  /** Makes everything that is missing. After a reload it first looks up what was sent before. */
  async setUp(): Promise<void> {
    this.#update({ setup: { phase: "running" } });
    try {
      if (this.#kept) await this.#resolveEarlier();
      else await this.#createWorld();
      if (this.#isStopped) return;
      const { example } = this.state;
      const isNew = !this.#kept!.saved.isReady;
      if (isNew) await prepare(this.#kept!, example, this.#mustDo);
      await this.#refresh();
      if (isNew && !isPrepared(this.state.facts!, example))
        await this.#refreshUntil((facts) => isPrepared(facts, example));
      this.#kept!.save({ isReady: true });
      this.#update({ setup: { phase: "ready" } });
    } catch (error) {
      this.#update({ setup: { phase: "failed", message: sentenceOf(error) } });
    }
  }

  /** The school promises what the file of the family says. */
  sign(): Promise<ActionState> {
    const { example } = this.state;
    return this.#act("sign", "school", (c) => c.signPromise(this.#kept!.fileToSign(example)));
  }

  confirm(checker: Checker): Promise<ActionState> {
    return this.#act(checker, checker, (client) => client.confirmList(this.#list().data));
  }

  /** The family proves the decision. What that leads to is up to the contract. */
  settle(as: FamilyAction): Promise<ActionState> {
    return this.#act(as, "family", (client) => client.settle(this.#file(), this.#list()));
  }

  /** The family says that the refund came by bank, and closes the promise. */
  release(): Promise<ActionState> {
    return this.#act("release", "family", (client) => client.release(this.#file(), PROMISED));
  }

  /** The school pays whom it owes. Who that is, and a late fee, comes from the contract. */
  repay(): Promise<ActionState> {
    return this.#act("repay", "school", (client) => client.pay(this.#file()));
  }

  /** The agency adds everything that it still has to the ready money. */
  addMoney(): Promise<ActionState> {
    const { agent } = this.state.facts!.balances;
    return this.#act("add", "agent", (client) => client.deposit(agent));
  }

  announceWithdrawal(): Promise<ActionState> {
    return this.#act("announce", "agent", (client) => client.announceWithdraw(TO_TAKE_OUT));
  }

  linkTo(id: PaymentId): string {
    return this.#kept!.linkTo(id);
  }

  /** What a payment link of this demo asks for. Throws a `SentenceError`. */
  open(link: string): { id: PaymentId; request: PaymentRequest } {
    return this.#kept!.open(link);
  }

  /** Pays a link of this demo. One that was paid before is not paid again. */
  pay(id: PaymentId): Promise<ActionState> {
    const { asset } = this.#kept!.saved;
    return this.#act(id, PAYMENTS[id].payer, async ({ session }) =>
      payRequest(session, this.open(this.linkTo(id)).request, asset),
    );
  }

  /** Asks for the result of a transaction that was not known. Sends nothing. */
  async lookAgain(who: Person): Promise<void> {
    const open = this.#open.of(this.#kept!.signers[who].address);
    if (open) await this.#act(open.id, who, () => invocationStatus(open.hash, open.expiresAt));
  }

  /** Only moves the clock on, for a screen that counts down. Without an answer it stays where it was. */
  async readClock(): Promise<void> {
    const now = await networkTime().catch(() => 0);
    const { facts } = this.state;
    if (facts && now > facts.now) this.#update({ facts: { ...facts, now } });
  }

  async #createWorld(): Promise<void> {
    this.#update({ log: [] });
    const { example, wallet } = this.state;
    const [made] = await Promise.all([
      newDemo(example, (id, hash) => this.#log({ id, hash })),
      wallet && openAccount(wallet),
    ]);
    if (!this.#isStopped) this.#kept = new Kept({ ...made, wallet, log: this.state.log });
  }

  /** The setup cannot go on without this step. */
  readonly #mustDo: Do = async (step, who, call) => {
    if (hasHappened(this.state, step)) return;
    const state = await this.#act(step, who, call);
    if (state.phase === "failed" || state.phase === "unknown")
      throw new SentenceError(state.message);
  };

  /** One action of one person at a time. The buttons ask the same, but two clicks can be faster. */
  async #act(id: ActionId, who: Person, call: Call): Promise<ActionState> {
    if (this.#running.has(who)) return this.state.actions[id] ?? { phase: "idle" };
    this.#running.set(who, id);
    const client = this.#client(who);
    const { address } = client.session;
    const before = this.state.facts;
    const state = await runAction(
      () => (this.#kept!.signers[who].check?.() ?? Promise.resolve()).then(() => call(client)),
      // Settled for the screen only when the new balances were read, too.
      (now) => this.#show(id, now.phase === "settled" ? { phase: "sent", hash: now.hash } : now),
      () => this.#open.of(address)?.hash,
    );
    const isKnown = state.phase === "settled" || (state.phase === "failed" && state.hash);
    if (isKnown || !client.session.unresolved) this.#open.forget(address);
    if (state.phase === "settled") {
      this.#log(entryOf(id, state));
      if (this.state.setup.phase === "ready")
        await this.#refreshUntil((facts) => haveChanged(before, facts));
    }
    this.#show(id, state);
    this.#running.delete(who);
    return state;
  }

  async #refresh(): Promise<void> {
    const { signers, file, saved } = this.#kept!;
    const { contract, asset } = saved;
    const { example } = this.state;
    const facts = await readFacts({ contract, token: tokenOf(asset), signers, example, file });
    this.#update({ facts });
  }

  /** The server that reads can be a moment behind the one that confirmed. */
  async #refreshUntil(isNew: (facts: Facts) => boolean): Promise<void> {
    for (let look = 1; look <= MAX_LOOKS; look++) {
      await this.#refresh().catch(() => undefined);
      if (this.state.facts && isNew(this.state.facts)) return;
      await pause(LOOK_AGAIN_MS);
    }
  }

  async #resolveEarlier(): Promise<void> {
    for (const { address } of Object.values(this.#kept!.signers)) {
      const open = this.#open.of(address);
      if (!open) continue;
      this.#update({ earlier: open.hash });
      const result = await resultOf(open);
      if (result.state === "confirmed") this.#log(entryOf(open.id, result));
      this.#open.forget(address);
    }
    this.#update({ earlier: undefined });
  }

  #client(who: Person): RefundClient {
    const known = this.#clients.get(who);
    if (known) return known;
    const { signers, saved } = this.#kept!;
    const currentAction = () => this.#running.get(who)!;
    const show = (state: ActionState) => this.#show(currentAction(), state);
    const signer = trackedSigner(signers[who], show, this.#open, currentAction);
    const client = new RefundClient(saved.contract, signer, this.#open.of(signer.address));
    this.#clients.set(who, client);
    return client;
  }

  #file() {
    return this.#kept!.file!;
  }

  #list() {
    return this.state.facts!.list!;
  }

  /** A payment that was made before is found again with the same hash. */
  #log(entry: LogEntry): void {
    if (this.state.log.some(({ hash }) => hash === entry.hash)) return;
    const log = [...this.state.log, entry];
    this.#update({ log });
    this.#kept?.save({ log });
  }

  #show(id: ActionId, state: ActionState): void {
    this.#update({ actions: { ...this.state.actions, [id]: state } });
  }

  #update(change: Partial<DemoState>): void {
    if (this.#isStopped) return;
    this.state = { ...this.state, ...change };
    this.#tell();
  }
}
