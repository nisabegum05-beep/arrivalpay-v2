import { SHORT_TIMES, STANDARD_TIMES } from "@arrivalpay/stellar";
import { firstDays } from "./demo/first-days.ts";
import { emptyReserve, visaApproved } from "./demo/other-examples.ts";
import { type Timing, visaRefused } from "./demo/refused.ts";
import { swapExample } from "./demo/swap.ts";
import { shortTimes } from "./demo/short-times.ts";
import { FeeBook, type Print, Story } from "./demo/story.ts";
import { createWorlds, type World } from "./demo/world.ts";
import { assertCodeOnTestnet, readDeployment } from "./lib/deployments.ts";

const show: Print = (line) => console.log(line);
const INTRODUCTION = `ArrivalPay demo on Stellar Testnet, with made-up people, lists and test money.

Students cross borders for language schools, high schools and universities. ArrivalPay makes the money
side safer, starting with the hardest moment: a refused visa.

A school promises a family to refund 25 TESTUSD if the visa is refused.
An agent keeps the money ready in a contract, so that the family does not wait for the school.
Three checkers read the official decision list, and two of them must confirm it.

After the decision come the first days: a new application, or the first payments in a new city.

Ireland and Czechia are two examples. Any country whose visa office publishes its decisions can be added.
First-days payments don't depend on the country.
`;

/** Runs an example out of sight and returns what it wrote, so that the first one stays readable. */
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
  show(INTRODUCTION);
  show("Creating accounts and contracts ...");
  const fees = new FeeBook();
  const plan = {
    refused: { times: STANDARD_TIMES },
    approved: { times: STANDARD_TIMES, familyStartsWith: "40" },
    emptyReserve: { times: STANDARD_TIMES },
    shortTimes: { times: SHORT_TIMES },
  };
  const { worlds, visitors } = await createWorlds(wasmHash, plan, fees);
  const example = (title: string, tell: (story: Story, world: World) => Promise<void>, on: World) =>
    later(
      (print) => new Story(title, fees, print),
      (story) => tell(story, on),
    );
  const approved = example(
    "EXAMPLE 2 · The visa is approved (Czechia)",
    visaApproved,
    worlds.approved,
  );
  const others = [
    approved,
    example(
      "EXAMPLE 3 · The visa is refused, but the reserve is too low (Czechia)",
      emptyReserve,
      worlds.emptyReserve,
    ),
    example(
      "EXAMPLE 4 · Rules that normally wait for days, with short time limits",
      shortTimes,
      worlds.shortTimes,
    ),
  ];
  const timing = await visaRefused(
    new Story("EXAMPLE 1 · The visa is refused (Ireland)", fees, show),
    worlds.refused,
  );
  // Starts only now, so that it cannot slow down the refund.
  let untilNewSchool = 0;
  const payments = later(
    (print) => new Story("FIRST DAYS · What comes after the decision", fees, print, "firstDays"),
    async (story) => {
      untilNewSchool = await firstDays(story, worlds, visitors, { ...timing, approval: approved });
    },
  );
  const swap = later(
    (print) => new Story("XLM INTO TESTUSD · At a made-up rate", fees, print, "firstDays"),
    async (story) => {
      if (!(await payments).error) await swapExample(story, visitors);
    },
  );
  others.push(payments, swap);
  show("The other examples are running at the same time. They follow here ...");
  for (const other of others) {
    const { lines, error } = await other;
    lines.forEach(show);
    if (error) throw error;
  }
  summary(worlds, fees, { ...timing, untilNewSchool });
}

function summary(
  worlds: Record<string, World>,
  fees: FeeBook,
  timing: Timing & { untilNewSchool: number },
): void {
  show("\nRESULT: every example ended as it should.\n");
  show(
    `Family paid after            ${timing.untilPaid.toFixed(1)} s from the start of this command`,
  );
  show(
    `                             ${timing.afterConfirmation.toFixed(1)} s from the second confirmation`,
  );
  show(`Refund used at a new school  ${timing.untilNewSchool.toFixed(1)} s after it arrived`);
  show(`Whole demo                   ${process.uptime().toFixed(1)} s`);
  show("\nNetwork fees in test XLM");
  fees.lines().forEach(show);
  show("\nContracts");
  Object.entries(worlds).forEach(([name, { contract }], index) =>
    show(
      `  example ${index + 1}  ${contract}${name === "shortTimes" ? "  (short time limits)" : ""}`,
    ),
  );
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
