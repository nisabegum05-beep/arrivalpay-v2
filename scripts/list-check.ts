import { parseArgs } from "node:util";
import { listPeriod, readVisaList } from "@arrivalpay/core";
import { loadListFile } from "./lib/list-file.ts";
import { loadVisaSource } from "./lib/visa-sources.ts";

const USAGE =
  "Usage: npm run list:check -- --source <id> --file <path or address> --start <day> --end <day>\n" +
  "Days are the first and the last day of the list, written as YYYY-MM-DD.";

function readOptions() {
  try {
    const text = { type: "string" } as const;
    const options = { source: text, file: text, start: text, end: text };
    const { source, file, start, end } = parseArgs({ options }).values;
    if (source && file && start && end) return { source, file, start, end };
  } catch {
    // An unknown option gets the same answer as a missing one.
  }
  throw new Error(USAGE);
}

try {
  const options = readOptions();
  const source = loadVisaSource(options.source);
  const period = listPeriod(options.start, options.end);
  const list = await readVisaList(source, await loadListFile(options.file), period);
  // The rows stay out of the output: they hold application numbers.
  console.log(`Office     ${source.name} (${source.id})
Use        ${source.movesMoney ? "made-up list, can move test money" : "real list, only checked"}
List type  ${source.listType}
Period     ${options.start} to ${options.end} (${list.data.start} to ${list.data.end})
Rows       ${list.rows.length} (${list.approved} approved, ${list.refused} refused)
File hash  ${list.data.fileSha256}
Root       ${list.data.root}
List id    ${list.id}`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
