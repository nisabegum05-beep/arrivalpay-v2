const TITLE = /<h1 class="article_title">([^<]*)<\/h1>/;
const BODY_START = '<div class="article_body">';
const BODY_END = "</article>";
const BLOCK_TAG = /<\/?(?:p|div|h\d|hr|br|ul|ol|li|table|tr|td)\b[^>]*>/gi;
const MONTH = /^[A-Z]+ ?\d{4}$/;
/**
 * A number has 12 digits, but some are published with a few less or one more. They stay as they are: nobody can know
 * the right one. A month has four digits, so it is never taken for a number.
 */
const NUMBER = /^[A-Z]{4}\d{10,13}$/;
const NUMBER_ANYWHERE = /[A-Z]{4}(?:\s|&nbsp;)*\d{10,}/g;
/** Spaces and characters without a width, which come from copying the numbers into the page. */
const BLANKS = /[\s\u200B-\u200D]+/g;

/** Reads the numbers from a page of the Czech Ministry of Foreign Affairs, one in each line. */
export function readCzechiaHtml(page: Uint8Array, title: string): string[] {
  const html = new TextDecoder().decode(page);
  if (TITLE.exec(html)?.[1]?.trim() !== title)
    throw new Error(`The page does not have the title "${title}".`);
  const [, body, ...others] = html.split(BODY_START);
  const end = body?.indexOf(BODY_END) ?? -1;
  if (body === undefined || end < 0 || others.length > 0) throw changed();

  const numbers: string[] = [];
  linesOf(body.slice(0, end)).forEach((line, index) => {
    if (MONTH.test(line)) return;
    const number = line.replace(BLANKS, "");
    // The line itself stays out of the error because it can hold an application number.
    if (!NUMBER.test(number))
      throw new Error(`Line ${index + 1} is neither a month nor an application number.`);
    numbers.push(number);
  });
  if (numbers.length === 0) throw new Error("There are no application numbers on the page.");
  // A number outside the part that was read would be missed without a word.
  if ([...html.matchAll(NUMBER_ANYWHERE)].length !== numbers.length) throw changed();
  return numbers;
}

function linesOf(body: string): string[] {
  return body
    .replace(BLOCK_TAG, "\n")
    .replace(/<[^>]*>/g, "")
    .replaceAll("&nbsp;", " ")
    .split("\n")
    .map((line) => line.replace(BLANKS, " ").trim())
    .filter((line) => line !== "");
}

function changed(): Error {
  return new Error("The structure of the page has changed, so it cannot be read safely.");
}
