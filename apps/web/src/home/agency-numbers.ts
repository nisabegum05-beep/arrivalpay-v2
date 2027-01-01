/** What a visitor can change. Money is in whole euros: this is a plan, and no payment uses it. */
export type AgencyInput = {
  students: number;
  refusedPercent: number;
  refund: number;
  readyMoney: number;
  /** Refused before the first school has repaid. */
  sameTime: number;
  unpaidPercent: number;
};

/** The planned part of the fee, for each approved student. "Product story" in docs/FACTS.md has it. */
const EARNS_FOR_EACH = 120;
const PERCENT = 100;

export const FIRST_NUMBERS: AgencyInput = {
  students: 100,
  refusedPercent: 44,
  refund: 2_500,
  readyMoney: 25_000,
  sameTime: 15,
  unpaidPercent: 5,
};
/** The largest numbers that the fields take. */
export const LIMITS: AgencyInput = {
  students: 10_000,
  refusedPercent: PERCENT,
  refund: 100_000,
  readyMoney: 10_000_000,
  sameTime: 10_000,
  unpaidPercent: PERCENT,
};

export function agencyNumbers(input: AgencyInput) {
  const { students, refusedPercent, refund, readyMoney, unpaidPercent } = input;
  const refused = Math.round((students * refusedPercent) / PERCENT);
  const approved = students - refused;
  const earns = approved * EARNS_FOR_EACH;
  const advanced = refused * refund;
  const lost = Math.min(Math.round((advanced * unpaidPercent) / PERCENT), readyMoney);

  const sameTime = Math.min(input.sameTime, refused);
  const paidAtOnce = refund === 0 ? sameTime : Math.min(sameTime, Math.floor(readyMoney / refund));
  const waiting = sameTime - paidAtOnce;

  const canLose = Math.min(advanced, readyMoney) > earns;
  return {
    refused,
    approved,
    earns,
    advanced,
    lost,
    left: earns - lost,
    paidAtOnce,
    waiting,
    debt: waiting * refund,
    /** The percent that schools may never repay. There is none when the agency cannot lose. */
    breakEven: canLose ? (earns / advanced) * PERCENT : undefined,
  };
}

/** Reads a field. What is not a number counts as nothing. */
export function wholeNumber(text: string, largest: number): number {
  const number = Number(text.replace(/[,\s]/g, ""));
  if (!Number.isFinite(number)) return 0;
  return Math.min(Math.max(Math.round(number), 0), largest);
}

const GLAD_FACES = ["happy", "smug", "calm"] as const;
const SAD_FACES = ["worried", "crying"] as const;

/** The first face shows the result. Every touch brings the next one that fits it. */
export function jarFace(left: number, touches: number) {
  const faces = left < 0 ? SAD_FACES : GLAD_FACES;
  return faces[touches % faces.length]!;
}
