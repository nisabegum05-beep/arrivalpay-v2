/** What the picture beside the text shows. The money is in test dollars. */
export type Picture = {
  isSigned: boolean;
  /** How many of the three checkers have confirmed the list. */
  checks: number;
  readyMoney: number;
  family: number;
};
type Part = { title: string; text: string; picture: Picture };

/** The picture before the first part is read. */
export const BEFORE: Picture = { isSigned: false, checks: 0, readyMoney: 100, family: 0 };
const signed = { ...BEFORE, isSigned: true };
const checked = { ...signed, checks: 2 };
const refunded = { ...checked, readyMoney: 75, family: 25 };

/** How it works, told with the numbers of the first example. */
export const PARTS: Part[] = [
  {
    title: "The school signs",
    text: "The family pays the school by bank, as always. The school signs a promise: if the visa is refused, it owes the money back. It does not have to lock any money.",
    picture: signed,
  },
  {
    title: "Two of three checkers confirm the list",
    text: "The visa office publishes its decisions as a list. No money moves until two checkers have confirmed the same list.",
    picture: checked,
  },
  {
    title: "The family gets its refund",
    text: "It proves the refusal with its row in the list. The full promised amount comes from the money that the agency keeps ready, as long as that covers it.",
    picture: refunded,
  },
  {
    title: "The school owes the agency",
    text: "It has seven days to pay without a fee. After that, 1 % is added. Once it has paid, the ready money is full again.",
    picture: { ...refunded, readyMoney: 100 },
  },
];
