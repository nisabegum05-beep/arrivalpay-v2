import { parseArgs } from "node:util";
import {
  checkEveryRow,
  type ListRow,
  listPeriod,
  readPageList,
  readVisaList,
  type VisaSource,
} from "@arrivalpay/core";
import { loadListFile, loadListFiles } from "./lib/list-file.ts";
import { loadVisaSource } from "./lib/visa-sources.ts";

const USAGE =
  "Usage: npm run list:check -- --source <id> --file <path or address> --start <day> --end <day>\n" +
  "Days are the first and the last day of the list, written as YYYY-MM-DD.\n" +
  "A cumulative list needs only --source. It has no days, and its pages are in the settings. If they\n" +
  "cannot be downloaded, save them and add --file <path> once for each page, in the same order.";

function readOptions() {
  try {
    const text = { type: "string" } as const;
    const options = {
      source: text,
      file: { ...text, multiple: true },
      start: text,
      end: text,
    } as const;
    const { source, file = [], start, end } = parseArgs({ options }).values;
    if (source) return { source, files: file, start, end };
  } catch {
    // An unknown option gets the same answer as a missing one.
  }
  throw new Error(USAGE);
}
type Options = ReturnType<typeof readOptions>;

// The rows stay out of the output of both functions: they hold application numbers.

function checkRows(source: string, root: string, rows: readonly ListRow[]) {
  const { proven, rejected } = checkEveryRow(source, root, rows);
  if (proven !== rows.length || rejected !== rows.length) process.exitCode = 1;
  const outOf = (count: number) => `${count} of ${rows.length}`;
  return `${outOf(proven)} rows proven, ${outOf(rejected)} rejected with the answer changed`;
}

async function checkPeriodList(source: VisaSource, { files, start, end }: Options) {
  const [file, ...others] = files;
  if (!file || others.length > 0 || !start || !end) throw new Error(USAGE);
  const list = await readVisaList(source, await loadListFile(file), listPeriod(start, end));
  return `Period     ${start} to ${end} (${list.data.start} to ${list.data.end})
Rows       ${list.rows.length} (${list.approved} approved, ${list.refused} refused)
File hash  ${list.data.fileSha256}
Root       ${list.data.root}
List id    ${list.id}
Check      ${checkRows(list.data.source, list.data.root, list.rows)}`;
}

async function checkPages(source: VisaSource, { files, start, end }: Options) {
  if (start || end) throw new Error(USAGE);
  const addresses = source.pages!.map(({ address }) => address);
  const list = readPageList(source, await loadListFiles(files.length > 0 ? files : addresses));
  return `Rows       ${list.rows.length} (${list.approved} approved, ${list.refused} refused)
Text hash  ${list.textSha256}
Root       ${list.root}
Check      ${checkRows(list.source, list.root, list.rows)}`;
}

try {
  const options = readOptions();
  const source = loadVisaSource(options.source);
  const check = source.listType === "cumulative" ? checkPages : checkPeriodList;
  const result = await check(source, options);
  console.log(`Office     ${source.name} (${source.id})
Use        ${source.movesMoney ? "made-up list, can move test money" : "real list, only checked"}
List type  ${source.listType}
${result}`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
