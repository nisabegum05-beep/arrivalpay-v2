import { spawnSync } from "node:child_process";

/** A Stellar secret key: `S` and 55 more base32 characters. */
const SECRET_KEY = "S[A-Z2-7]{55}";

const GIT_GREP_NO_MATCH = 1;

/**
 * Returns the paths under `root` that hold a Stellar secret key, and never the key itself.
 *
 * It searches the staged content as well as the files on disk, because a key that was staged
 * and then removed from the file would still end up in the next commit.
 */
export function findFilesWithSecrets(root: string): string[] {
  const paths = [...searchPaths(root, "--cached"), ...searchPaths(root, "--untracked")];
  return [...new Set(paths)].sort();
}

function searchPaths(root: string, scope: "--cached" | "--untracked"): string[] {
  const args = ["grep", "-lzaE", "--no-color", "--full-name", scope, "-e", SECRET_KEY];
  // The C locale keeps [A-Z] to ASCII capitals; other locales may also match lower case.
  const env = { ...process.env, LC_ALL: "C" };
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8", env });

  if (result.error) throw result.error;
  if (result.status === GIT_GREP_NO_MATCH && result.stderr === "") return [];
  if (result.status !== 0) throw new Error(`git grep failed: ${result.stderr.trim()}`);
  return result.stdout.split("\0").filter((path) => path !== "");
}
