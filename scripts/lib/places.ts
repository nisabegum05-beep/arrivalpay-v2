import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type FirstDaysSettings, parsePlaces, type Seller } from "@arrivalpay/core";

const FILE = resolve(import.meta.dirname, "../../config/first-days.json");

export function loadPlaces(file = FILE): FirstDaysSettings {
  return parsePlaces(JSON.parse(readFileSync(file, "utf8")));
}

export function seller({ places }: FirstDaysSettings, place: string, id: string): Seller {
  const found = places.find((p) => p.id === place)?.sellers.find((s) => s.id === id);
  if (!found) throw new Error(`The place "${place}" has no seller "${id}" in the settings.`);
  return found;
}
