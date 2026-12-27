import { parseAmount } from "@arrivalpay/core";
import { readPendingWithdrawal, readPromise, SHORT_TIMES } from "@arrivalpay/stellar";
import { APPLICATIONS, confirmTwice, now, publishAfter, refundFile } from "./made-up.ts";
import { expectStatus } from "./other-examples.ts";
import { prepareAgent } from "./refused.ts";
import type { Story } from "./story.ts";
import type { World } from "./world.ts";

/** The network's clock moves in ledgers, so a rule that ends at a second is tried a little later. */
const LEDGERS_LATER = 8;
const MINUTES_10 = 600 / 86_400;
const until = (seconds: number) =>
  new Promise((resolve) =>
    setTimeout(resolve, Math.max(0, seconds + LEDGERS_LATER - now()) * 1000),
  );

/** The rules that normally wait for days, in the same contract with short time limits. */
export async function shortTimes(story: Story, world: World): Promise<void> {
  const { client, money } = world;
  story.print(
    "  The same rules apply to every visa office: here one promise is for Czechia and one for Ireland.",
  );
  story.part("Getting ready (with only 10 in the reserve)");
  await prepareAgent(story, world, "10");
  story.part("The promises and the decision");
  const unused = refundFile(
    world,
    "test-cz",
    APPLICATIONS["test-cz"].other,
    (SHORT_TIMES.termMin + 15) / 86_400,
  );
  await story.sent(
    "school",
    "The school makes a promise that nobody will need",
    client("school").signPromise(unused),
  );
  const file = refundFile(world, "test-ie", APPLICATIONS["test-ie"].refused, MINUTES_10);
  await story.sent(
    "school",
    "The school promises to refund 25",
    client("school").signPromise(file),
  );

  const ten = parseAmount("10");
  await story.sent(
    "agent",
    "The agent announces that it will take out 10",
    client("agent").announceWithdraw(ten),
  );
  await story.blocked("Taking it out at once", "TOO_EARLY", client("agent").withdraw(ten));
  const list = await publishAfter(file);
  await confirmTwice(story, world, list);
  await story.sent(
    "caller of settle",
    "A stranger proves that the visa was refused: the reserve is too low",
    client("stranger").settle(file, list),
  );
  await until((await readPendingWithdrawal(world.contract))!.earliest);
  await story.blocked(
    "Taking money out while a family is waiting",
    "NOT_ENOUGH_MONEY",
    client("agent").withdraw(ten),
  );
  story.money(await money(), { family: "0.00", reserve: "10.00" });

  await story.sent("agent", "The agent adds 90", client("agent").deposit(parseAmount("90")));
  await story.sent(
    "caller of settle",
    "The same proof again: now the family is paid",
    client("stranger").settle(file, list),
  );
  story.money(await money(), { family: "25.00", reserve: "75.00", school: "100.00" });
  await story.sent("agent", "The agent takes out the announced 10", client("agent").withdraw(ten));
  story.money(await money(), { reserve: "65.00", agent: "10.00" });

  const { agentPaidAt } = (await readPromise(world.contract, file))!;
  await until(agentPaidAt + SHORT_TIMES.lateGrace);
  await story.sent(
    "school",
    "The school repays late, with a fee of 1 %",
    client("school").pay(file),
  );
  story.money(await money(), { family: "25.00", reserve: "90.25", school: "74.75" });

  await until(unused.termEnd + SHORT_TIMES.claimWindow);
  await story.sent(
    "caller of expire",
    "Anyone closes the unused promise after its time",
    client("stranger").expire(unused),
  );
  await expectStatus(world, unused, "Closed");
}
