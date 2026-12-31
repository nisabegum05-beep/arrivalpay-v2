import { listPeriod, type ListRow, readVisaList, type VisaList } from "@arrivalpay/core";
import { readPromise, STANDARD_TIMES, transactionUrl } from "@arrivalpay/stellar";
import { periodAfter } from "@arrivalpay/test-world";
import { parseArgs } from "node:util";
import { confirmTwice, refundFile, withRow } from "./demo/made-up.ts";
import { prepareAgent } from "./demo/refused.ts";
import { FeeBook, Story } from "./demo/story.ts";
import { createWorlds, type World } from "./demo/world.ts";
import { assertCodeOnTestnet, readDeployment } from "./lib/deployments.ts";
import { loadListFile } from "./lib/list-file.ts";
import { loadVisaSource } from "./lib/visa-sources.ts";
import { assertSameCounts, copyList, listText, readSavedList } from "./replay/copy-list.ts";

const COPY_OFFICE = "test-ie";
const show = (line: string) => console.log(line);

function readOptions(): { file?: string } {
  try {
    return parseArgs({ options: { file: { type: "string" } } }).values;
  } catch {
    throw new Error("Usage: npm run replay:testnet [-- --file <path>]");
  }
}

/** The real list stays in memory. Only its counts and the new rows leave this function. */
async function copyOfTheSavedList(place?: string): Promise<{ list: VisaList; rows: ListRow[] }> {
  const { list: saved } = readDeployment();
  const office = loadVisaSource(saved.office);
  const file = await loadListFile(place ?? saved.file);
  const list = await readSavedList(office, file, listPeriod(saved.firstDay, saved.lastDay), saved);
  show(`THE REAL LIST
  ${office.name}, ${saved.firstDay} to ${saved.lastDay}
  File hash matches the confirmed one: yes
  Root matches the confirmed one: yes
  ${counts(list)}

THE COPY
  Kept: every decision
  Replaced: the application numbers (random), the dates and the order of the rows`);
  return { list, rows: copyList(list.rows) };
}

const counts = ({ rows, approved, refused }: VisaList) =>
  `${rows.length} decisions: ${approved} approved, ${refused} refused`;

/** The school signs for one refused application of the copy, before anybody publishes the copy. */
async function promiseFor(story: Story, world: World, number: string) {
  story.part("The promise");
  await prepareAgent(story, world);
  story.money(await world.money(), { family: "0.00", reserve: "100.00" });
  const file = refundFile(world, COPY_OFFICE, number);
  const signed = world.client("school").signPromise(file);
  await story.sent("school", "The school promises to refund 25", signed);
  const promise = await readPromise(file.contract, file);
  if (!promise) throw new Error("The promise is not in the contract.");
  return { file, signedAt: promise.signedAt };
}

/** Publishes the copy as a new list of a made-up office. Its dates start after the signature. */
async function publishCopy(story: Story, rows: ListRow[], signedAt: number) {
  story.part("The copy of the list");
  const text = new TextEncoder().encode(listText(rows));
  const copy = await readVisaList(loadVisaSource(COPY_OFFICE), text, periodAfter(signedAt));
  story.print(`  ${counts(copy)}`);
  return copy;
}

/** Returns the transaction that paid the family. */
async function payFromCopy(story: Story, world: World, list: VisaList, rows: ListRow[]) {
  const refused = rows.find(({ result }) => result === "Refused")!;
  const { file, signedAt } = await promiseFor(story, world, refused.number);
  const copy = await publishCopy(story, rows, signedAt);
  assertSameCounts(list, copy);
  await confirmTwice(story, world, copy, "the copy");

  story.part("The refund");
  const stranger = world.client("stranger");
  const changed = withRow(copy, { ...refused, result: "Approved" });
  await story.blocked(
    "The refusal changed into an approval",
    "INVALID_PROOF",
    stranger.settle(file, changed),
  );
  const settled = await stranger.settle(file, copy);
  await story.sent("caller of settle", "The refusal is proven", Promise.resolve(settled));
  story.money(await world.money(), { family: "25.00", reserve: "75.00", school: "100.00" });
  return settled.hash;
}

try {
  const { file } = readOptions();
  const { wasmHash } = readDeployment();
  show("A refund on Stellar Testnet with a copy of a real visa list. No real number is shown.\n");
  const [{ list, rows }] = await Promise.all([
    copyOfTheSavedList(file),
    assertCodeOnTestnet(wasmHash),
  ]);
  const fees = new FeeBook();
  show("\nCreating accounts and a contract ...");
  const { worlds } = await createWorlds(wasmHash, { replay: { times: STANDARD_TIMES } }, fees);
  const story = new Story("A refusal in the copy pays the family", fees, show);
  const payment = await payFromCopy(story, worlds.replay, list, rows);
  show(
    `\nRESULT: a refusal in the copy paid the family 25 TESTUSD, after ${process.uptime().toFixed(0)} s.`,
  );
  show(transactionUrl(payment));
} catch (error) {
  console.error(`\nThe replay stopped before its end.\n${(error as Error).message}`);
  process.exit(1);
}
