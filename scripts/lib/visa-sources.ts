import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseVisaSource, type VisaSource } from "@arrivalpay/core";

export const SOURCES_FOLDER = resolve(import.meta.dirname, "../../config/sources");

export function loadVisaSource(id: string, folder = SOURCES_FOLDER): VisaSource {
  const known = readdirSync(folder).map((file) => basename(file, ".json"));
  if (!known.includes(id))
    throw new Error(`There is no visa office "${id}". Known offices: ${known.join(", ")}.`);
  const source = parseVisaSource(JSON.parse(readFileSync(join(folder, `${id}.json`), "utf8")));
  // The id goes into every hash, so a copied file with the old id would point to another office.
  if (source.id !== id) throw new Error(`The settings in ${id}.json have another id.`);
  return source;
}
