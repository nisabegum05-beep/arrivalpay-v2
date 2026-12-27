import type { ListRow } from "../../format/hashing.ts";
import type { PageHeading } from "../heading.ts";
import { rowsFromLines } from "./text-rows.ts";

type TextPiece = { x: number; y: number; text: string };

/** Cells of one row are not always at exactly the same height. */
const SAME_ROW_HEIGHT = 2;
/** The one heading with digits. It is on every page, and any other line with digits is an error. */
const PERIOD_HEADING =
  /^Decisions for period from (\d{2})\/(\d{2})\/(\d{4}) to (\d{2})\/(\d{2})\/(\d{4})$/;
const OFFICE_HEADING = /^Mission: (\D+)$/;
const ERRORS_ONLY = 0;

/** Reads the weekly decision report that the Irish visa offices publish as a PDF. */
export async function readIrelandPdf(
  file: Uint8Array,
): Promise<{ rows: ListRow[]; headings: PageHeading[] }> {
  const pages = await pdfPages(file);
  return { rows: rowsFromLines(pages.flat(), PERIOD_HEADING), headings: pages.map(pageHeading) };
}

function pageHeading(lines: readonly string[]): PageHeading {
  const found = (heading: RegExp) =>
    lines.map((line) => heading.exec(line)).filter((match) => match !== null);
  const periods = found(PERIOD_HEADING);
  const offices = found(OFFICE_HEADING).map(([, name]) => name);
  const [, d1, m1, y1, d2, m2, y2] = periods.length === 1 ? periods[0]! : [];
  return {
    ...(offices.length > 0 && { office: offices.join(" and ") }),
    ...(y2 && { firstDay: `${y1}-${m1}-${d1}`, lastDay: `${y2}-${m2}-${d2}` }),
  };
}

/** The lines of text on each page. */
async function pdfPages(file: Uint8Array): Promise<string[][]> {
  // Loaded here because the library is large and most users of core never open a PDF. The worker
  // comes along so that a browser needs no separate file for it.
  const [{ getDocument }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs"),
  ]);
  // The library takes over the bytes it is given, so it gets a copy.
  const task = getDocument({
    data: Uint8Array.from(file),
    verbosity: ERRORS_ONLY,
    isEvalSupported: false,
  });
  try {
    const document = await task.promise;
    const pages: string[][] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const { items } = await (await document.getPage(number)).getTextContent();
      const pieces = items.flatMap((item): TextPiece[] => {
        if (!("str" in item) || item.str.trim() === "") return [];
        const [, , , , x, y] = item.transform as number[];
        return [{ x: x!, y: y!, text: item.str.trim() }];
      });
      pages.push(linesOfPage(pieces));
    }
    return pages;
  } catch {
    throw new Error(
      "The file is not a PDF that can be opened. If it came from a web address, download it in a browser and give its path.",
    );
  } finally {
    await task.destroy();
  }
}

/** Joins the pieces at the same height, from top to bottom and from left to right. */
function linesOfPage(pieces: readonly TextPiece[]): string[] {
  const lines: TextPiece[][] = [];
  for (const piece of pieces.toSorted((a, b) => b.y - a.y)) {
    const line = lines.at(-1);
    if (line && line[0]!.y - piece.y <= SAME_ROW_HEIGHT) line.push(piece);
    else lines.push([piece]);
  }
  return lines.map((line) =>
    line
      .sort((a, b) => a.x - b.x)
      .map(({ text }) => text)
      .join(" "),
  );
}
