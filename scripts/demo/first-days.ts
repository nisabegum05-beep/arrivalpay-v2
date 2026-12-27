import {
  createRequest,
  type PaymentRequest,
  type PaymentTerms,
  previewRequest,
  readRequest,
  requestLink,
} from "@arrivalpay/core";
import { findPayment, type PaymentResult, payRequest, transactionUrl } from "@arrivalpay/stellar";
import { loadPlaces, seller } from "../lib/places.ts";
import type { Story } from "./story.ts";
import type { Visitors, World } from "./world.ts";

/**
 * The refunded family applies to a new school, and another student arrives and pays there. Returns
 * the seconds between the refund and its use.
 */
export async function firstDays(
  story: Story,
  worlds: { refused: World; approved: World },
  visitors: Visitors,
  { untilPaid, approval }: { untilPaid: number; approval: Promise<{ error?: Error }> },
): Promise<number> {
  story.print(`  The story goes on: the refunded family applies to another school, and the student with the visa arrives.
  These are plain payments without the contract, and they don't depend on the country.
  The demo merchants are played by this demo. No real business is involved.`);
  const untilUsed = (await newApplication(story, worlds.refused, visitors)) - untilPaid;
  story.print(
    `  ${untilUsed.toFixed(0)} s after the refund arrived, it has paid for a new application.`,
  );
  if ((await approval).error) throw new Error("The visa was not approved, so nobody travels.");
  story.part("The student of example 2 has the visa and arrives");
  await arrival(story, worlds.approved, visitors);
  return untilUsed;
}

/** Returns when the new school was paid, in seconds since the start of the program. */
async function newApplication(story: Story, world: World, visitors: Visitors): Promise<number> {
  story.part("The family of example 1 applies to a new school with the money it got back");
  const family = world.client("family").session;
  const money = async () => ({
    "refunded family": await visitors.balance(family.address),
    "new school": await visitors.balance(visitors.address("new school")),
  });
  story.money(await money(), { "refunded family": "25.00", "new school": "0.00" });
  const request = openSellerLink(story, visitors, "dublin", "new-school", "new school");
  const pay = () => payRequest(family, request, visitors.asset);
  const paid = pay();
  await story.sent("family", "The family pays the application fee from its refund", paid);
  const paidAt = process.uptime();
  story.money(await money(), { "refunded family": "20.00", "new school": "5.00" });

  showAsPaid(story, "The family opens the same link again", await pay(), await paid);
  story.money(await money(), { "refunded family": "20.00", "new school": "5.00" });
  return paidAt;
}

async function arrival(story: Story, world: World, visitors: Visitors): Promise<void> {
  const { asset, student } = visitors;
  const family = world.client("family").session;
  const money = async () => {
    const holders = [family.address, student.address, ...addresses("tram", "phone shop")];
    const [home, own, tram, shop] = await Promise.all(holders.map(visitors.balance));
    return { "student's family": home!, student: own!, tram: tram!, "phone shop": shop! };
  };
  const addresses = (...who: ("tram" | "phone shop")[]) => who.map(visitors.address);
  story.money(await money(), { "student's family": "40.00", student: "0.00" });
  const support = openLink(story, visitors, student.address, {
    recipientName: "The student of example 2",
    kind: "family-support",
    description: "First weeks",
    amount: "15",
  });
  await story.sent(
    "family",
    "The family pays the link that the student sent",
    payRequest(family, support, asset),
  );
  story.money(await money(), { "student's family": "25.00", student: "15.00" });

  const ticket = openSellerLink(story, visitors, "prague", "tram", "tram");
  const [once, twice] = [0, 1].map(() => payRequest(student, ticket, asset));
  await story.sent("student", "The student presses Pay twice: there is one payment", once!);
  if ((await once!).hash !== (await twice!).hash) throw new Error("The ticket was paid twice.");
  story.money(await money(), { student: "9.00", tram: "6.00" });
  const search = await findPayment(ticket);
  if (search.state !== "paid") throw new Error("The merchant cannot find the payment.");
  story.print("  ✓ The demo merchant finds the payment by the hash of its request");

  const card = openSellerLink(story, visitors, "prague", "sim", "phone shop");
  await story.sent("student", "The student buys a SIM card", payRequest(student, card, asset));
  story.money(await money(), {
    "student's family": "25.00",
    student: "5.00",
    tram: "6.00",
    "phone shop": "4.00",
  });
}

function openSellerLink(
  story: Story,
  visitors: Visitors,
  place: string,
  id: string,
  account: Parameters<Visitors["address"]>[0],
): PaymentRequest {
  const { name, kind, description, amount } = seller(loadPlaces(), place, id);
  const terms = { recipientName: name, kind, description, amount };
  return openLink(story, visitors, visitors.address(account), terms);
}

/** The recipient makes a link. Whoever opens it sees this before anything is signed. */
function openLink(
  story: Story,
  { asset }: Visitors,
  recipient: string,
  terms: PaymentTerms,
): PaymentRequest {
  const { paymentPage } = loadPlaces();
  const link = requestLink(createRequest({ recipient, ...terms }, asset), paymentPage);

  const request = readRequest(link, paymentPage, asset);
  const { to, purpose, ...shown } = previewRequest(request);
  const until = new Date(shown.expiresAt * 1000).toISOString().slice(0, 16).replace("T", " ");
  story.print(`  ? A payment link asks for ${shown.amount} ${shown.asset}, valid until ${until} UTC
    For:     ${purpose.label}, ${purpose.description}
    Name:    "${to.claimedName}" (written by whoever made the link, not checked)
    Account: ${to.address}`);
  return request;
}

function showAsPaid(story: Story, text: string, again: PaymentResult, paid: PaymentResult): void {
  if (!again.alreadyPaid || again.hash !== paid.hash)
    throw new Error("The same request was paid twice.");
  story.print(`  ✓ ${text}: it is already paid, nothing is sent\n    ${transactionUrl(paid.hash)}`);
}
