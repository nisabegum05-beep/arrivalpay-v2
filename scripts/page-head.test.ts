import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const WEBSITE = resolve(import.meta.dirname, "../apps/web");
const html = readFileSync(resolve(WEBSITE, "index.html"), "utf8").replace(/\s+/g, " ");
const meta = (name: string) =>
  new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(html)?.[1];

const HEADLINE = "Visa refused? Get your refund today";

describe("the head of the page", () => {
  it("names the first page in the tab as in its headline, before and after the code has run", () => {
    const title = `ArrivalPay · ${HEADLINE}`;
    expect(html).toContain(`<title>${title}</title>`);
    const navigation = readFileSync(resolve(WEBSITE, "src/app/navigation.ts"), "utf8");
    expect(navigation).toContain(`home: "${title}"`);
  });

  it("shows the headline and the condition of the refund under a shared link", () => {
    expect(meta("og:title")).toBe(HEADLINE);
    expect(meta("og:description")).toBe(meta("description"));
    expect(meta("og:description")).toContain("as long as it covers the refund");
  });

  it("shows a picture of the right size under a shared link", () => {
    const address = new URL(meta("og:image")!);
    expect(address.protocol).toBe("https:");
    const picture = readFileSync(resolve(WEBSITE, "public", address.pathname.slice(1)));
    expect(picture.toString("latin1", 1, 4)).toBe("PNG");
    const size = [picture.readUInt32BE(16), picture.readUInt32BE(20)];
    expect(size).toEqual([1200, 630]);
    expect(size.map(String)).toEqual([meta("og:image:width"), meta("og:image:height")]);
    expect(meta("og:image:alt")).toContain(HEADLINE);
    expect(meta("twitter:card")).toBe("summary_large_image");
  });
});
