/**
 * The exact words of "Product story" in docs/FACTS.md, sentence by sentence. The first sentence is
 * the headline of its section. words.test.ts compares them.
 */
export const PROBLEM = [
  "Families pay a school before they know if the visa will be approved.",
  "If it is refused, many don't know what they will get back, or when.",
  "One student reported a refusal to a school in Ireland in June 2025.",
  "By April 2026, the €2,810 refund still hadn't arrived.",
] as const;
export const SOLUTION = [
  "With ArrivalPay, the school signs its refund promise up front.",
  "If the visa is refused, the family is paid from money the education agency keeps ready, as long as it covers the refund.",
  "The school then owes the agency.",
] as const;
export const GOAL = [
  "We start with refused visas.",
  "Our goal is to make money safer for students moving abroad for language school, high school or university, from the first payment to their first days in a new city.",
] as const;
