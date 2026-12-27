import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Keypair } from "@stellar/stellar-sdk";

export const KEYS_FOLDER = join(homedir(), ".arrivalpay-keys");

/** Writes the keys of a lasting contract outside the repository. Nothing here ever reads them. */
export function saveKeys(name: string, keys: Record<string, Keypair>, folder = KEYS_FOLDER): void {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  chmodSync(folder, 0o700);
  const content = Object.entries(keys).map(([role, key]) => [
    role,
    { address: key.publicKey(), secret: key.secret() },
  ]);
  try {
    writeFileSync(
      join(folder, `${name}.json`),
      JSON.stringify(Object.fromEntries(content), null, 2),
      { mode: 0o600, flag: "wx" },
    );
  } catch {
    throw new Error(`The key file ${name}.json already exists or cannot be written.`);
  }
}
