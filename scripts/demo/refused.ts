import { parseAmount } from "@arrivalpay/core";
import { transactionUrl } from "@arrivalpay/stellar";
import { APPLICATIONS, now, publish, publishAfter, refundFile, withRow } from "./made-up.ts";
import type { Story } from "./story.ts";
import type { World } from "./world.ts";

const DAY = 86_400;

export type Timing = {
  /** Seconds since the start of the program. */
  untilPaid: number;
  afterConfirmation: number;
};

const PROVED_BY_A_STRANGER = `A stranger proves that the visa was refused
    Anyone can do this, not only the family, the school or the agent. The money still goes only to
    the family.`;

/** The first example: the visa is refused and the family has its money within seconds. */
export async function visaRefused(story: Story, world: World): Promise<Timing> {
  const { client, money } = world;
  const file = refundFile(world, "test-ie", APPLICATIONS["test-ie"].refused);
  story.money(await money(), { family: "0.00", reserve: "0.00", school: "100.00" });
  story.part(
    "Getting ready (last week's list is here to show that an old decision does not count)",
  );

  // Last week's list names the same application, but it was published before the promise.
  const old = await publish("test-ie", now() - 8 * DAY, now() - DAY);
  await Promise.all([
    prepareAgent(story, world),
    story.sent(
      "checker 1",
      "checker 1 confirms last week's list",
      client("checker 1").confirmList(old.data),
    ),
    story.sent(
      "checker 2",
      "checker 2 confirms last week's list",
      client("checker 2").confirmList(old.data),
    ),
  ]);
  story.money(await money(), { reserve: "100.00", agent: "0.00" });
  story.part("The promise and the decision");
  await story.sent(
    "school",
    "The school promises to refund 25",
    client("school").signPromise(file),
  );

  const stranger = client("stranger");
  await story.blocked("A list from before the promise", "OLD_LIST", stranger.settle(file, old));
  const list = await publishAfter(file);
  await story.sent(
    "checker 1",
    "checker 1 confirms the new list",
    client("checker 1").confirmList(list.data),
  );
  await story.blocked(
    "A list with one confirmation",
    "LIST_NOT_CONFIRMED",
    stranger.settle(file, list),
  );
  await story.sent(
    "checker 2",
    "checker 2 confirms the new list",
    client("checker 2").confirmList(list.data),
  );
  const confirmedAt = performance.now();
  const forged = withRow(list, { number: file.number, result: "Approved" });
  await story.blocked(
    "The refusal changed into an approval",
    "INVALID_PROOF",
    stranger.settle(file, forged),
  );

  const settled = await stranger.settle(file, list);
  const timing = {
    untilPaid: process.uptime(),
    afterConfirmation: (performance.now() - confirmedAt) / 1000,
  };
  await story.sent("caller of settle", PROVED_BY_A_STRANGER, Promise.resolve(settled));
  story.money(await money(), { family: "25.00", reserve: "75.00", school: "100.00" });
  announcePaid(story, timing, settled.hash);

  await story.sent(
    "school",
    "The school repays the agent, without a fee",
    client("school").pay(file),
  );
  story.money(await money(), { family: "25.00", reserve: "100.00", school: "75.00" });
  return timing;
}

/** The agent fills the reserve and says how much this school may promise. */
export async function prepareAgent(story: Story, world: World, reserve = "100"): Promise<void> {
  const agent = world.client("agent");
  await story.sent(
    "agent",
    `The agent puts ${reserve} into the reserve`,
    agent.deposit(parseAmount(reserve)),
  );
  await story.sent(
    "agent",
    "The agent lets the school promise up to 50",
    agent.setLimit(world.address("school"), parseAmount("50")),
  );
}

function announcePaid(story: Story, timing: Timing, hash: string): void {
  const line = "=".repeat(78);
  story.print(`
  ${line}
  THE FAMILY HAS ITS MONEY:  0.00 → 25.00 TESTUSD
  ${timing.untilPaid.toFixed(0)} s after the demo started, ${timing.afterConfirmation.toFixed(0)} s after the second confirmation
  ${transactionUrl(hash)}
  ${line}
  The school now owes these 25 to the agent.
`);
}
