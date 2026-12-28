import { builtinModules } from "node:module";
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

// Dependencies point one way only: scripts and apps/web → packages/test-world → packages/stellar →
// packages/core. scripts/boundaries.test.ts pins every rule below.

const NO_SCRIPTS = {
  regex: "^(\\.\\./)+scripts/",
  message: "Only scripts may use scripts. Shared code belongs in a package.",
};
const NO_APPS = {
  regex: "^(\\.\\./)+apps/",
  message: "Packages must not depend on the website.",
};
const NO_TEST_WORLD = {
  regex: "^(@arrivalpay/test-world|(\\.\\./)+test-world/)",
  message: "This package never sees a secret key. Only the demo and the website make test keys.",
};
const NO_PACKAGE_PATH = {
  regex: "^(\\.\\./)+packages/",
  message: "Use the name of the package, such as @arrivalpay/core.",
};
const NO_STELLAR = {
  regex: "^(@arrivalpay/stellar|(\\.\\./)+stellar/)",
  message: "core has no network access. Move the code to packages/stellar instead.",
};
const NO_NODE = {
  regex: `^(node:.*|${builtinModules.join("|")})$`,
  message: "The packages must also run in a browser.",
};
const NO_NETWORK_SDK = {
  regex: "^@stellar/stellar-sdk(?!/base$)",
  message: "core may use only @stellar/stellar-sdk/base, the part without network clients.",
};
const STELLAR_LIMITS = [NO_SCRIPTS, NO_APPS, NO_TEST_WORLD, NO_NODE];
const NODE_GLOBALS = ["Buffer", "process", "global"];
const NETWORK_GLOBALS = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"];

/** `refund` and `first-days` stay separate so that a fault in one cannot stop the other. */
function noSibling(sibling) {
  return {
    regex: `^(\\.\\./)+(${sibling}/|index\\.ts$)`,
    message: `Do not import ${sibling} here. Shared code belongs in accounts or network.`,
  };
}

/** A later config block replaces this rule instead of adding to it, so list every pattern. */
function restrictImports(...patterns) {
  return { "no-restricted-imports": ["error", { patterns }] };
}

export default defineConfig(
  { ignores: ["**/node_modules/", "target/", "apps/web/dist/", ".vercel/"] },
  js.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    files: ["packages/**/*.ts", "apps/**/*.{ts,tsx}"],
    // A refund file, a list or a test key must never end up in a log.
    rules: { "no-console": "error" },
  },
  {
    files: ["packages/core/**/*.ts"],
    rules: {
      ...restrictImports(NO_SCRIPTS, NO_APPS, NO_STELLAR, NO_TEST_WORLD, NO_NODE, NO_NETWORK_SDK),
      "no-restricted-globals": ["error", ...NODE_GLOBALS, ...NETWORK_GLOBALS],
    },
  },
  {
    files: ["packages/stellar/**/*.ts"],
    rules: {
      ...restrictImports(...STELLAR_LIMITS),
      "no-restricted-globals": ["error", ...NODE_GLOBALS],
    },
  },
  {
    files: ["packages/stellar/src/refund/**/*.ts"],
    rules: restrictImports(...STELLAR_LIMITS, noSibling("first-days")),
  },
  {
    files: ["packages/stellar/src/first-days/**/*.ts"],
    rules: restrictImports(...STELLAR_LIMITS, noSibling("refund")),
  },
  {
    files: ["packages/test-world/**/*.ts"],
    rules: {
      ...restrictImports(NO_SCRIPTS, NO_APPS, NO_NODE),
      "no-restricted-globals": ["error", ...NODE_GLOBALS],
    },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    rules: {
      ...restrictImports(NO_SCRIPTS, NO_NODE, NO_PACKAGE_PATH),
      "no-restricted-globals": ["error", ...NODE_GLOBALS],
    },
  },
);
