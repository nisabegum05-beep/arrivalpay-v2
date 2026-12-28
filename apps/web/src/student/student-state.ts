import type { PaymentId } from "../demo/payments.ts";
import type { FamilyState } from "../family/family-state.ts";

export type StudentFacts = {
  /** Where the refund stands. */
  family: FamilyState;
  familyHas: string;
  studentHas: string;
  /** The payments of this demo that were already made. */
  paid: PaymentId[];
};
export type StudentView = {
  title: string;
  text: string;
  /** The payment links that this screen shows. */
  links: PaymentId[];
  isOver: boolean;
};

const IN_THE_CITY: PaymentId[] = ["ticket", "sim"];

/** What the decision leads to: another school after a refusal, the new city after an approval. */
export function studentView({ family, familyHas, studentHas, paid }: StudentFacts): StudentView {
  const waiting = { links: [], isOver: false };
  switch (family) {
    case "unsigned":
    case "signed":
    case "one-check":
    case "not-listed":
      return {
        ...waiting,
        title: "First comes the decision.",
        text: "When the visa office has decided, the way goes on here: to the new city, or to another school.",
      };
    case "refund-ready":
    case "refund-waits":
    case "recorded":
      return {
        ...waiting,
        title: "First comes the refund.",
        text: "The visa was refused. When the family has its money back, it can try another school.",
      };
    case "paid":
      return anotherSchool(familyHas, paid.includes("new-school"));
    case "approval-open":
    case "approved":
      return newCity(studentHas, paid);
    case "ended":
      return {
        links: [],
        isOver: true,
        title: "This example has ended.",
        text: "Start it again, or try the other one.",
      };
  }
}

function anotherSchool(familyHas: string, isPaid: boolean): StudentView {
  const links: PaymentId[] = ["new-school"];
  if (!isPaid)
    return {
      links,
      isOver: false,
      title: "The refund is back. Try another school.",
      text: "The new school sends a link for its application fee. The family pays it from the refund.",
    };
  return {
    links,
    isOver: true,
    title: "The new school has its fee.",
    text: `The refund went on to the next try. The family has ${familyHas} left.`,
  };
}

function newCity(studentHas: string, paid: PaymentId[]): StudentView {
  if (!paid.includes("support"))
    return {
      links: ["support"],
      isOver: false,
      title: "Approved. The new city is next.",
      text: "You need money for the first weeks. Send your family a link.",
    };
  const links: PaymentId[] = ["support", ...IN_THE_CITY];
  if (!IN_THE_CITY.every((id) => paid.includes(id)))
    return {
      links,
      isOver: false,
      title: `You have ${studentHas}. Time to arrive.`,
      text: "Pay your first ticket and a SIM card. Each seller has its own link.",
    };
  return {
    links,
    isOver: true,
    title: "You have arrived.",
    text: `The ticket and the SIM card are paid. You have ${studentHas} left.`,
  };
}
