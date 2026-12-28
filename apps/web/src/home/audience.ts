/** `mark` is the part of the text that is marked with a pen. */
type Report = { text: string; mark: string; source: string; href: string };
/** One for each example country. */
export type Example = Report & { country: "Ireland" | "Czechia" };

/** Every report is a row of "Product story" in docs/FACTS.md. Audience.test.tsx compares them. */
export const PAID_FIRST: Example[] = [
  {
    country: "Ireland",
    text: "A course of 25 weeks costs €3,500 to more than €5,500.",
    mark: "€3,500 to more than €5,500",
    source: "The Journal, 2 May 2026",
    href: "https://www.thejournal.ie/students-refunds-language-schools-7027638-May2026/",
  },
  {
    country: "Czechia",
    text: "A university in Prague sends the letter for the visa after the full fee is paid.",
    mark: "after the full fee is paid",
    source: "Charles University",
    href: "https://ujop.cuni.cz/UJOPEN-271.html",
  },
];

export const HELD_BACK: Example[] = [
  {
    country: "Ireland",
    text: "More than 100 students contacted the Council for International Students about late or missing refunds.",
    mark: "More than 100 students",
    source: "The Irish Times, 18 July 2026",
    href: "https://www.irishtimes.com/ireland/education/2026/07/18/language-schools-face-sanctions-after-inquiry-into-alleged-failure-to-return-student-fees/",
  },
  {
    country: "Czechia",
    text: "The Indian embassy in Prague has several complaints about fees that were not refunded.",
    mark: "several complaints",
    source: "Embassy of India, Prague",
    href: "https://www.eoiprague.gov.in/page/advisory-for-indian-students/",
  },
];

export const QUOTE: Report & { from: string } = {
  text: "I have to work a full eight months just to reach this amount.",
  mark: "a full eight months",
  from: "A student who had tried for 14 months to get €2,177 back",
  source: "RTÉ, 1 May 2026",
  href: "https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/",
};
