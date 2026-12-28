export type Source = { text: string; source: string; href: string };
/** `mark` is the part of the text that is marked with a pen. */
type Report = Source & { mark: string };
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

/** Why a school has a reason to take part: it answers for refunds that do not come. */
export const SCHOOLS: Source = {
  text: "A language school lost its place on the official list of approved courses after it failed to refund students whose visas were refused.",
  source: "The Journal, 14 December 2026",
  href: "https://www.thejournal.ie/icot-college-closure-refunds-7253157-Dec2026/",
};

/** Why an agency has a reason to take part: missing refunds are its problem, too. */
export const AGENCIES: Source = {
  text: "In 2026, three agencies in Mongolia reported that more than 250 young people were struggling to get refunds from six schools abroad.",
  source: "RTÉ, 1 May 2026",
  href: "https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/",
};

export const QUOTE: Report & { from: string } = {
  text: "I have to work a full eight months just to reach this amount.",
  mark: "a full eight months",
  from: "A student who paid €2,540 and still waited for €2,177 after 14 months",
  source: "RTÉ, 1 May 2026",
  href: "https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/",
};
