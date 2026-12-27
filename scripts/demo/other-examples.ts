import { parseAmount } from "@arrivalpay/core";
import { readPromise } from "@arrivalpay/stellar";
import {
  APPLICATIONS,
  confirmTwice,
  now,
  publishAfter,
  publish,
  refundFile,
  withRow,
} from "./made-up.ts";
import { prepareAgent } from "./refused.ts";
import type { Story } from "./story.ts";
import type { World } from "./world.ts";

const DAY = 86_400;

/** An approval ends the promise, and the list of another visa office does not count. */
export async function visaApproved(story: Story, world: World): Promise<void> {
  const { client, money } = world;
  story.part("Getting ready");
  await prepareAgent(story, world);
  story.money(await money(), { family: "40.00", reserve: "100.00" });
  story.part("The promise and the decision");
  const file = refundFile(world, "test-cz", APPLICATIONS["test-cz"].approved);
  await story.sent(
    "school",
    "The school promises to refund 25",
    client("school").signPromise(file),
  );

  const start = now() - 60;
  const foreign = await publish("test-ie", start, start + DAY);
  await confirmTwice(story, world, foreign, "a list of another visa office (Ireland)");
  const mixed = withRow(foreign, { number: file.number, result: "Refused" });
  await story.blocked(
    "A list of another visa office",
    "WRONG_SOURCE",
    client("stranger").settle(file, mixed),
  );

  const own = await publishAfter(file);
  await confirmTwice(story, world, own);
  await story.sent(
    "caller of settle",
    "A stranger proves that the visa was approved: the promise ends, nobody is paid",
    client("stranger").settle(file, own),
  );
  await expectStatus(world, file, "Closed");
  story.money(await money(), { family: "40.00", reserve: "100.00", school: "100.00" });
}

/** A refusal is never lost: it is recorded with too little money and paid once there is enough. */
export async function emptyReserve(story: Story, world: World): Promise<void> {
  const { client, money } = world;
  story.part("Getting ready (with only 10 in the reserve)");
  await prepareAgent(story, world, "10");
  story.part("The promise and the decision");
  const file = refundFile(world, "test-cz", APPLICATIONS["test-cz"].refused);
  await story.sent(
    "school",
    "The school promises to refund 25",
    client("school").signPromise(file),
  );
  const list = await publishAfter(file);
  await confirmTwice(story, world, list);
  story.money(await money(), { family: "0.00", reserve: "10.00" });

  await story.sent(
    "caller of settle",
    "A stranger proves that the visa was refused: it is recorded, not paid yet",
    client("stranger").settle(file, list),
  );
  await expectStatus(world, file, "OwedToFamily");
  story.money(await money(), { family: "0.00", reserve: "10.00" });
  await story.sent("agent", "The agent adds 90", client("agent").deposit(parseAmount("90")));
  await story.sent(
    "caller of settle",
    "The same proof again: now the family is paid",
    client("stranger").settle(file, list),
  );
  story.money(await money(), { family: "25.00", reserve: "75.00" });
}

export async function expectStatus(
  world: World,
  file: Parameters<typeof readPromise>[1],
  expected: string,
): Promise<void> {
  const status = (await readPromise(world.contract, file))?.status;
  if (status !== expected)
    throw new Error(`The promise is ${status ?? "missing"}, but it should be ${expected}.`);
}
