import { SHORT_TIMES, STANDARD_TIMES } from "@arrivalpay/stellar";
import { ireland, type Timing } from "./demo/ireland.ts";
import { firstDays } from "./demo/first-days.ts";
import { czechia, emptyReserve } from "./demo/other-examples.ts";
import { shortTimes } from "./demo/short-times.ts";
import { FeeBook, type Print, Story } from "./demo/story.ts";
import { createWorlds, type World } from "./demo/world.ts";
import { assertCodeOnTestnet, readDeployment } from "./lib/deployments.ts";

const show: Print = (line) => console.log(line);

/** Runs an example out of sight and returns what it wrote, so that Ireland stays readable. */
async function later(
  makeStory: (print: Print) => Story,
  example: (story: Story) => Promise<void>,
): Promise<{ lines: string[]; error?: Error }> {
  const lines: string[] = [];
  try {
    await example(makeStory((line) => lines.push(line)));
    return { lines };
  } catch (error) {
    return { lines, error: error as Error };
  }
}

async function run(): Promise<void> {
  const { wasmHash } = readDeployment();
  await assertCodeOnTestnet(wasmHash);
  show("ArrivalPay demo on Stellar Testnet, with made-up people, lists and test money.");
  show("Creating accounts and contracts ...");
  const fees = new FeeBook();
  const plan = {
    ireland: { times: STANDARD_TIMES },
    czechia: { times: STANDARD_TIMES, familyStartsWith: "40" },
    emptyReserve: { times: STANDARD_TIMES },
    shortTimes: { times: SHORT_TIMES },
  };
  const { worlds, visitors } = await createWorlds(wasmHash, plan, fees);
  const example = (title: string, tell: (story: Story, world: World) => Promise<void>, on: World) =>
    later(
      (print) => new Story(title, fees, print),
      (story) => tell(story, on),
    );
  const czech = example("CZECHIA: the visa is approved", czechia, worlds.czechia);
  const others = [
    czech,
    example("EMPTY RESERVE: a refusal waits for money", emptyReserve, worlds.emptyReserve),
    example("SHORT TIME LIMITS: rules that wait for days", shortTimes, worlds.shortTimes),
  ];
  const timing = await ireland(
    new Story("IRELAND: the visa is refused", fees, show),
    worlds.ireland,
  );
  // Starts only now, so that it cannot slow down the refund.
  others.push(
    later(
      (print) => new Story("FIRST DAYS: plain payments, no contract", fees, print, "firstDays"),
      (story) => firstDays(story, worlds, visitors, czech),
    ),
  );
  show("The other examples are running at the same time. They follow here ...");
  for (const other of others) {
    const { lines, error } = await other;
    lines.forEach(show);
    if (error) throw error;
  }
  summary(worlds, fees, timing);
}

function summary(worlds: Record<string, World>, fees: FeeBook, timing: Timing): void {
  show("\nRESULT: every example ended as it should.\n");
  show(
    `Family paid after            ${timing.untilPaid.toFixed(1)} s from the start of this command`,
  );
  show(
    `                             ${timing.afterConfirmation.toFixed(1)} s from the second confirmation`,
  );
  show(`Whole demo                   ${process.uptime().toFixed(1)} s`);
  show("\nNetwork fees in test XLM");
  fees.lines().forEach(show);
  show("\nContracts");
  for (const [name, { contract }] of Object.entries(worlds))
    show(`  ${name.padEnd(14)} ${contract}${name === "shortTimes" ? "  (short time limits)" : ""}`);
}

try {
  await run();
} catch (error) {
  console.error(
    `\nThe demo stopped before its end, so this run proves nothing.\n${(error as Error).message}`,
  );
  // Examples that are still running would write after this message.
  process.exit(1);
}
