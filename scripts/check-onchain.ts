import { listPeriod, type ListRow, readVisaList } from "@arrivalpay/core";
import { checkRow } from "@arrivalpay/stellar";
import { readDeployment } from "./lib/deployments.ts";
import { loadListFile } from "./lib/list-file.ts";
import { loadVisaSource } from "./lib/visa-sources.ts";

const yesOrNo = (value: boolean) => (value ? "yes" : "no");

// Checks one row of a real published list against the contract. The file stays in memory, and
// neither the row nor its number is ever shown.
try {
  const { contract, list: saved } = readDeployment();
  const file = await loadListFile(saved.file);
  const period = listPeriod(saved.firstDay, saved.lastDay);
  const list = await readVisaList(loadVisaSource(saved.office), file, period);
  const row = list.rows[0]!;
  const changed: ListRow = { ...row, result: row.result === "Refused" ? "Approved" : "Refused" };
  const [isListed, isChangedListed] = await Promise.all(
    [row, changed].map((each) => checkRow(contract, list, each)),
  );
  const isSameFile = list.data.fileSha256 === saved.fileSha256;
  console.log(`row: ${yesOrNo(isListed!)} / changed row: ${yesOrNo(isChangedListed!)}`);
  console.log(`file hash matches: ${yesOrNo(isSameFile)} (${list.data.fileSha256})`);
  if (!isListed || isChangedListed || !isSameFile) process.exitCode = 1;
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
