import type { Source } from "./audience.ts";
import type { Point } from "./map.ts";

/** The size of cases-map.svg. Every point below is in its units. */
export const CASES_MAP = { width: 1200, height: 640 };

type Case = Omit<Source, "text"> & {
  country: string;
  /** Short enough for a card on the map. */
  fact: string;
  /** Where the pin stands. */
  pin: Point;
  /** The middle of the card on a wide map. */
  card: Point;
};

/** Every case is a row of "Product story" in docs/FACTS.md. Cases.test.tsx compares them. */
export const CASES: Case[] = [
  {
    country: "South Korea",
    fact: "170 students refused, about half of their fees already spent",
    source: "The Korea Herald, 30 June 2026",
    href: "https://www.koreaherald.com/article/10792665",
    pin: [971, 237],
    card: [1060, 96],
  },
  {
    country: "Türkiye",
    fact: "The refund came more than 11 months after the refusal",
    source: "DHA, 20 May 2026",
    href: "https://www.dha.com.tr/gundem/vizesi-reddedilen-hintli-ogrencinin-turkce-egitim-ucreti-kdk-karariyla-iade-edildi-2876701",
    pin: [645, 226],
    card: [806, 330],
  },
  {
    country: "France",
    fact: "Students without a visa could not get their fees back",
    source: "French Senate, 4 February 2026",
    href: "https://www.senat.fr/rap/l25-350/l25-3501.pdf#page=16",
    pin: [540, 194],
    card: [642, 480],
  },
  {
    country: "United Kingdom",
    fact: "A student said that an £8,000 deposit was kept",
    source: "The PIE News, 26 May 2026",
    href: "https://thepienews.com/the-pie-investigates-the-real-cost-of-non-refundable-deposits",
    pin: [532, 167],
    card: [362, 76],
  },
  {
    country: "Czechia",
    fact: "Several complaints about fees that were not refunded",
    source: "Embassy of India, Prague",
    href: "https://www.eoiprague.gov.in/page/advisory-for-indian-students/",
    pin: [582, 180],
    card: [730, 78],
  },
  {
    country: "Canada",
    fact: "The college promised a refund only after a news team asked",
    source: "CBC News, 5 January 2023",
    href: "https://www.cbc.ca/lite/story/1.6703281",
    pin: [265, 205],
    card: [134, 330],
  },
  {
    country: "New Zealand",
    fact: "Four requests for help with a refund in one year",
    source: "Study Complaints, 28 September 2026",
    href: "https://www.studycomplaints.org.nz/resources/2026-report-summary",
    pin: [1106, 578],
    card: [936, 552],
  },
  {
    country: "Ireland",
    fact: "More than 250 young people struggled to get refunds, agencies said",
    source: "RTÉ, 1 May 2026",
    href: "https://www.rte.ie/news/education/2026/0501/1571154-english-language-schools/",
    pin: [508, 166],
    card: [388, 344],
  },
];
