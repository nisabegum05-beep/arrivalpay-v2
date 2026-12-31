import { parseRefundFile, type PaymentRequest, type RefundFile } from "@arrivalpay/core";
import type { Example } from "./examples.ts";
import { newFileText } from "./new-file.ts";
import { newLink, openLink, type PaymentId, PAYMENTS } from "./payments.ts";
import { type Party, type Person, signersOf } from "./people.ts";
import { type SavedDemo, saveDemo } from "./storage.ts";

export type Origin = {
  /** The address of the visitor's wallet, when it takes the place of the family. */
  wallet?: string;
  /** What the tab kept of this demo before a reload. */
  saved?: SavedDemo;
  /** Where the demo is kept. Without it, in the tab. */
  save?: (demo: SavedDemo) => void;
};

/** What the tab keeps of one demo: its keys, its contract, the file of the family and its links. */
export class Kept {
  readonly signers: Record<Person, Party>;
  #saved: SavedDemo;
  #hasEnded = false;
  readonly #store: (demo: SavedDemo) => void;

  constructor(saved: SavedDemo, store: (demo: SavedDemo) => void = saveDemo) {
    this.#store = store;
    this.signers = signersOf(saved.secrets, saved.wallet);
    this.#saved = saved;
    this.save({});
  }

  get saved(): SavedDemo {
    return this.#saved;
  }

  /** Another demo takes its place in the tab, and this one must not write over it. */
  end(): void {
    this.#hasEnded = true;
  }

  save(change: Partial<SavedDemo>): void {
    if (this.#hasEnded) return;
    this.#saved = { ...this.#saved, ...change };
    this.#store(this.#saved);
  }

  /** Undefined until the school has signed once. */
  get file(): RefundFile | undefined {
    const { file } = this.#saved;
    return file === undefined ? undefined : parseRefundFile(file);
  }

  /** Written once and kept: the same file is used for a second try. */
  fileToSign(example: Example): RefundFile {
    const { contract, file } = this.#saved;
    const { school, family } = this.signers;
    if (file === undefined)
      this.save({ file: newFileText(example, contract, school.address, family.address) });
    return this.file!;
  }

  /** Made once and kept: a second link would be a second payment. */
  linkTo(id: PaymentId): string {
    const { links, sellers, asset } = this.#saved;
    const { payee } = PAYMENTS[id];
    const address = payee === "student" ? this.signers.student.address : sellers[payee];
    const link = links[id] ?? newLink(id, address!, asset);
    if (!links[id]) this.save({ links: { ...links, [id]: link } });
    return link;
  }

  /** What a link of this demo asks for. Throws a `SentenceError`. */
  open(link: string): { id: PaymentId; request: PaymentRequest } {
    return openLink(link, this.#saved.links, this.#saved.asset);
  }
}
