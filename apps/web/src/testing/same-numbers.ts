/** Whether every number of a text on the page is also in the row of docs/FACTS.md that proves it. */
export function sameNumbers(text: string, row: string): boolean {
  const numbers = text.match(/\d[\d,.]*\d|\d+/g) ?? [];
  return numbers.every((number) => row.includes(number));
}
