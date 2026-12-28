import { displayAmount } from "@arrivalpay/core";
import { quoteSwap, swapXlm } from "@arrivalpay/stellar";
import type { Story } from "./story.ts";
import type { Visitors } from "./world.ts";

const XLM = "20";
const EXAMPLE_PRICE = "4";

/** The student turns XLM into TESTUSD and knows before signing how much arrives at least. */
export async function swapExample(story: Story, visitors: Visitors): Promise<void> {
  const { asset, student, balance, offer } = visitors;
  const money = async () => ({ student: await balance(student.address) });
  story.print(
    `  Everyone in this demo pays in the same test dollar, so the currency does not change with the country.
  Loading or withdrawing local money is not built yet.
  This demo sells the TESTUSD itself, for ${EXAMPLE_PRICE} XLM each. The rate is an example, not a market price.`,
  );
  const made = await story.sent(
    "seller of TESTUSD",
    "The demo offers 100 TESTUSD",
    offer({ amount: "100", price: EXAMPLE_PRICE }),
  );
  story.money(await money(), { student: "5.00" });

  const quote = await quoteSwap(student.address, XLM, asset, made);
  const [expected, atLeast] = [quote.expected, quote.atLeast].map(displayAmount);
  story.print(`  ? ${XLM} XLM give about ${expected} ${asset.code} now
    At least ${atLeast} must arrive, or nothing happens.`);
  await story.blocked(
    "A swap that would bring less than was agreed",
    "RATE_CHANGED",
    swapXlm(student, { ...quote, atLeast: "5.0000001" }),
  );
  await story.sent("student", `The student swaps ${XLM} XLM`, swapXlm(student, quote));
  story.money(await money(), { student: "10.00" });
}
