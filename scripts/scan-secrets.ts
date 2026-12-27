import { resolve } from "node:path";
import { findFilesWithSecrets } from "./lib/secret-scan.ts";

const paths = findFilesWithSecrets(resolve(import.meta.dirname, ".."));

if (paths.length > 0) {
  console.error("Secret key found. Remove it from these files before committing:");
  for (const path of paths) console.error(`  ${path}`);
  process.exitCode = 1;
} else {
  console.log("No secret keys found.");
}
