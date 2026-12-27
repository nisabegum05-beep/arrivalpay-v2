import type { ListRow } from "../../format/hashing.ts";
import { rowsFromLines } from "./text-rows.ts";

type TextPiece = { x: number; y: number; text: string };

/** Cells of one row are not always at exactly the same height. */
const SAME_ROW_HEIGHT = 2;
/** The one heading with digits. It is on every page, and any other line with digits is an error. */
const PERIOD_HEADING = /^Decisions for period from \d{2}\/\d{2}\/\d{4} to \d{2}\/\d{2}\/\d{4}$/;
const ERRORS_ONLY = 0;

/** Reads the weekly decision report that the Irish visa offices publish as a PDF. */
export async function readIrelandPdf(file: Uint8Array): Promise<ListRow[]> {
  return rowsFromLines(await pdfLines(file), PERIOD_HEADING);
}

async function pdfLines(file: Uint8Array): Promise<string[]> {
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
    const lines: string[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const { items } = await (await document.getPage(number)).getTextContent();
      const pieces = items.flatMap((item): TextPiece[] => {
        if (!("str" in item) || item.str.trim() === "") return [];
        const [, , , , x, y] = item.transform as number[];
        return [{ x: x!, y: y!, text: item.str.trim() }];
      });
      lines.push(...linesOfPage(pieces));
    }
    return lines;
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
