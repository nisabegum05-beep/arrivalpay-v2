import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { build, type Rolldown } from "vite";
import { madeUpPdf } from "../packages/core/src/sources/test/made-up-pdf.ts";

const ROOT = resolve(import.meta.dirname, "..");
/** What Vite puts in place of a Node module when it builds for a browser. */
const NODE_MODULE_STUB = "__vite-browser-external";

let folder: string;
beforeAll(() => (folder = mkdtempSync(join(tmpdir(), "browser-build-"))));
afterAll(() => rmSync(folder, { recursive: true }));

/** Builds code that imports the packages, as a web page would. */
async function buildForBrowser(code: string): Promise<Rolldown.OutputChunk[]> {
  const entry = "virtual:page";
  const result = (await build({
    root: ROOT,
    configFile: false,
    logLevel: "silent",
    plugins: [
      {
        name: "page",
        resolveId: (id) => (id.endsWith(entry) ? entry : undefined),
        load: (id) => (id === entry ? code : undefined),
      },
    ],
    build: { write: false, minify: false, lib: { entry, formats: ["es"], fileName: "page" } },
  })) as Rolldown.RolldownOutput[];
  return result.flatMap(({ output }) => output).filter((file) => file.type === "chunk");
}
const nodeModules = (chunks: Rolldown.OutputChunk[]) =>
  chunks.flatMap(({ moduleIds, imports }) =>
    [...moduleIds, ...imports].filter((id) => id.includes(NODE_MODULE_STUB) || /^node:/.test(id)),
  );

it("notices a Node module in a browser build", async () => {
  const chunks = await buildForBrowser('import fs from "node:fs"; console.log(fs);');
  expect(nodeModules(chunks)).not.toEqual([]);
});

it("builds both packages for a browser and runs them without Node's globals", async () => {
  const chunks = await buildForBrowser(
    'export * from "@arrivalpay/core"; export * from "@arrivalpay/stellar";',
  );
  expect(nodeModules(chunks)).toEqual([]);
  for (const { fileName, code } of chunks) writeFileSync(join(folder, fileName), code);
  const page = chunks.find(({ isEntry }) => isEntry)!.fileName;

  const pdf = madeUpPdf([
    [
      { x: 50, y: 800, text: "Decisions for period from 01/02/2027 to 07/02/2027" },
      { x: 50, y: 780, text: "Mission: Testville" },
      { x: 50, y: 700, text: "00000042" },
      { x: 300, y: 700, text: "Refused" },
    ],
  ]);
  writeFileSync(
    join(folder, "run.mjs"),
    `for (const name of ["process", "Buffer", "global"]) globalThis[name] = undefined;
    const { createRefundFile, createRequest, listPeriod, parseRefundFile, readRequest, readVisaList, refundFileText, requestHash, requestLink, resultFor, RefundClient } =
      await import("./${page}");
    const account = "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7";
    const contract = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
    const office = { id: "xx-test", numberPattern: "[0-9]{8}", reader: "ireland-pdf", officeInFile: "Testville", movesMoney: true };
    const terms = { contract, school: account, family: account, amount: 1n, number: "00000042", termEnd: 1 };
    const file = parseRefundFile(refundFileText(createRefundFile(office, terms)));
    const list = await readVisaList(office, new Uint8Array([${pdf.join()}]), listPeriod("2027-02-01", "2027-02-07"));
    new RefundClient(contract, { address: account, sign: () => Promise.reject() });
    const [asset, page] = [{ code: "TESTUSD", issuer: account }, "https://a.example/pay"];
    const wanted = { recipient: account, recipientName: "Tram", kind: "transport", description: "Pass", amount: "6" };
    const request = createRequest(wanted, asset);
    const isSame = requestHash(readRequest(requestLink(request, page), page, asset)) === requestHash(request);
    console.log("result:", resultFor(list, file.number), "request:", isSame);`,
  );
  const run = spawnSync(process.execPath, [join(folder, "run.mjs")], { encoding: "utf8" });
  expect(run.stderr).toBe("");
  expect(run.stdout.trim()).toBe("result: Refused request: true");
}, 60_000);
