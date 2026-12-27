import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { loadPlaces, seller } from "./places.ts";

it("reads the examples, and every seller says that it is a demo", () => {
  const { places } = loadPlaces();
  expect(places.length).toBeGreaterThan(1);
  for (const { name } of places.flatMap(({ sellers }) => sellers))
    expect(name).toMatch(/^Demo merchant: /);
});

it("finds a seller in a new city that is only in the settings", () => {
  const folder = mkdtempSync(join(tmpdir(), "places-"));
  try {
    const file = join(folder, "first-days.json");
    const terms = { kind: "transport", description: "Pass", amount: "3" };
    const sellers = [{ id: "ferry", name: "Ferry", ...terms }];
    const places = [{ id: "testville", name: "Testville", sellers }];
    writeFileSync(file, JSON.stringify({ paymentPage: "https://a.example/pay", places }));
    const settings = loadPlaces(file);
    expect(seller(settings, "testville", "ferry")).toMatchObject({ name: "Ferry" });
    expect(() => seller(settings, "testville", "bus")).toThrow(/testville.*bus/);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
