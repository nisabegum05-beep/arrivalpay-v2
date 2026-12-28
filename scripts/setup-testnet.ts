import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { listPeriod, readVisaList, type VisaList } from "@arrivalpay/core";
import {
  codeKey,
  deployContract,
  instanceKey,
  type InvocationResult,
  listKey,
  network,
  RefundClient,
  SigningSession,
  STANDARD_TIMES,
  storedUntil,
  uploadContractCode,
} from "@arrivalpay/stellar";
import {
  createAccounts,
  deployAssetContract,
  fundAccount,
  keypairSigner,
} from "@arrivalpay/test-world";
import { Asset, Keypair } from "@stellar/stellar-sdk";
import { type Deployment, writeDeployment } from "./lib/deployments.ts";
import { KEYS_FOLDER, saveKeys } from "./lib/key-file.ts";
import { loadListFile } from "./lib/list-file.ts";
import { loadVisaSource } from "./lib/visa-sources.ts";

const WASM = resolve(import.meta.dirname, "../target/wasm32v1-none/release/arrivalpay.wasm");
const ASSET_CODE = "TESTUSD";
/** A published list that stays confirmed on chain, so that anyone can check a row against it. */
const LIST = {
  office: "ie-ankara",
  file: "https://assets.ireland.ie/documents/Ankara_Visa_Decisions_13_June_to_20_June_2026.pdf",
  firstDay: "2026-06-13",
  lastDay: "2026-06-20",
};

function readWasm(): Uint8Array {
  try {
    return Uint8Array.from(readFileSync(WASM));
  } catch {
    throw new Error('The contract is not built yet. Run "stellar contract build --locked" first.');
  }
}

/** Waits for one transaction, shows it and returns what it created. */
async function done<T>(
  text: string,
  call: Promise<Omit<InvocationResult, "value"> & { value?: T }>,
): Promise<T> {
  const { state, hash, fee, message, value } = await call;
  if (state !== "confirmed") throw new Error(`${text}: ${message ?? state} Transaction ${hash}`);
  console.log(`${text.padEnd(28)} ${(fee ?? "").padStart(12)} XLM  ${hash}`);
  return value as T;
}

async function deploy(wasm: Uint8Array, list: VisaList): Promise<Deployment> {
  const [deployer, issuer, agent, first, second, third] = Array.from({ length: 6 }, () =>
    Keypair.random(),
  ) as [Keypair, Keypair, Keypair, Keypair, Keypair, Keypair];
  // Saved before they are used, so that a contract never exists without its keys.
  const name = `testnet-${new Date().toISOString().replaceAll(":", "-")}`;
  saveKeys(name, { deployer, issuer, agent, checker1: first, checker2: second, checker3: third });
  console.log(`Keys saved in ${KEYS_FOLDER} for this contract only.`);

  await fundAccount(deployer.publicKey());
  const holders = [{ key: agent, amount: "100" }];
  const others = [first, second, third];
  const accounts = { funder: deployer, issuer, assetCode: ASSET_CODE, holders, others };
  await done("Accounts", createAccounts(accounts));
  const asset = new Asset(ASSET_CODE, issuer.publicKey());
  const token = asset.contractId(network.passphrase);
  await done(
    "TESTUSD contract",
    deployAssetContract(issuer, { code: ASSET_CODE, issuer: issuer.publicKey() }),
  );

  const session = new SigningSession(keypairSigner(deployer));
  const wasmHash = await done("Contract code", uploadContractCode(session, wasm));
  const checkers = [first, second, third].map((key) => key.publicKey());
  const setup = { token, agent: agent.publicKey(), checkers, times: STANDARD_TIMES };
  const contract = await done("Contract", deployContract(session, wasmHash, setup));
  for (const [index, checker] of [first, second].entries()) {
    const client = new RefundClient(contract, keypairSigner(checker));
    await done(`List, checker ${index + 1}`, client.confirmList(list.data));
  }
  const { fileSha256, root } = list.data;
  const saved = { ...LIST, fileSha256, root, id: list.id };
  return { network: "testnet", wasmHash, contract, token, agent: setup.agent, list: saved };
}

async function showLife({ wasmHash, contract, list }: Deployment): Promise<void> {
  const keys = {
    "contract code": codeKey(wasmHash),
    "contract record": instanceKey(contract),
    "list record": listKey(contract, list.id),
  };
  console.log("\nStored on Testnet until about (docs/CONTRACT.md says how to renew it):");
  for (const [name, key] of Object.entries(keys)) {
    const until = await storedUntil(key);
    console.log(
      `  ${name.padEnd(16)} ${until ? new Date(until * 1000).toISOString().slice(0, 10) : "not stored"}`,
    );
  }
}

try {
  const wasm = readWasm();
  // Read before anything is created, so that a missing list leaves nothing half done.
  const period = listPeriod(LIST.firstDay, LIST.lastDay);
  const list = await readVisaList(
    loadVisaSource(LIST.office),
    await loadListFile(LIST.file),
    period,
  );
  const deployment = await deploy(wasm, list);
  writeDeployment(deployment);
  await showLife(deployment);
  console.log(`\nContract ${deployment.contract} is written to config/deployments.testnet.json.`);
} catch (error) {
  console.error(`The setup did not finish. ${(error as Error).message}`);
  process.exitCode = 1;
}
