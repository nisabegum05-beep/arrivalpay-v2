import { globSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { expect, it } from "vitest";

const WEBSITE = resolve(import.meta.dirname, "../apps/web/src");
/** Comes with every page. */
const SHELL = "main.tsx";
/** The other pages, and their styles, are loaded a few seconds later. */
const FIRST_PAGE = "home/Home.tsx";

/** A type is gone when the site is built, so it brings nothing with it. */
const IMPORT = /^(?:import|export)(?! type)(?:[^;"]* from)? "(\.[^"]+)"/gm;

const read = (file: string) => readFileSync(file, "utf8");

/** What comes with a file at once. A page that is loaded later does not count. */
function comesWith(file: string, found = new Set<string>()): Set<string> {
  if (found.has(file)) return found;
  found.add(file);
  for (const [, path] of read(file).matchAll(IMPORT))
    comesWith(resolve(dirname(file), path!), found);
  return found;
}

const allStyles = globSync("**/*.css", { cwd: WEBSITE }).map((file) => join(WEBSITE, file));

it("brings the style of everything that the first page shows", () => {
  const files = [SHELL, FIRST_PAGE].flatMap((file) => [...comesWith(join(WEBSITE, file))]);
  const shown = files.flatMap((file) => [...read(file).matchAll(/className="([^"]+)"/g)]);
  const classes = new Set(shown.flatMap(([, names]) => names!.split(" ")));
  const withoutStyle = [...classes].filter((name) => {
    // A rule of its own. One for a certain place, such as ".role .paper", belongs to that place.
    const styledIn = allStyles.filter((file) => read(file).includes(`\n.${name} {`));
    return styledIn.length > 0 && !styledIn.some((file) => files.includes(file));
  });
  expect(classes.size).toBeGreaterThan(10);
  expect(withoutStyle).toEqual([]);
});

it("brings no Stellar code with the first page, so that it opens fast", () => {
  const files = [SHELL, FIRST_PAGE].flatMap((file) => [...comesWith(join(WEBSITE, file))]);
  const withStellar = files.filter((file) =>
    /^(?:import|export)(?! type)[^;]* from "@(?:arrivalpay|stellar)\/(?!core")/m.test(read(file)),
  );
  expect(withStellar).toEqual([]);
});
