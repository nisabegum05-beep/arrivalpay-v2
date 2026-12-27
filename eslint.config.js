import { builtinModules } from "node:module";
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

// Dependencies point one way only: scripts → packages/stellar → packages/core.
// scripts/boundaries.test.ts pins every rule below.

const NO_SCRIPTS = {
  regex: "^(\\.\\./)+scripts/",
  message: "Packages must not depend on scripts.",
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
  { ignores: ["**/node_modules/", "target/"] },
  js.configs.recommended,
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    files: ["packages/**/*.ts"],
    // A caller decides what to show. A refund file or a list must never end up in a log.
    rules: { "no-console": "error" },
  },
  {
    files: ["packages/core/**/*.ts"],
    rules: {
      ...restrictImports(NO_SCRIPTS, NO_STELLAR, NO_NODE, NO_NETWORK_SDK),
      "no-restricted-globals": ["error", ...NODE_GLOBALS, ...NETWORK_GLOBALS],
    },
  },
  {
    files: ["packages/stellar/**/*.ts"],
    rules: {
      ...restrictImports(NO_SCRIPTS, NO_NODE),
      "no-restricted-globals": ["error", ...NODE_GLOBALS],
    },
  },
  {
    files: ["packages/stellar/src/refund/**/*.ts"],
    rules: restrictImports(NO_SCRIPTS, NO_NODE, noSibling("first-days")),
  },
  {
    files: ["packages/stellar/src/first-days/**/*.ts"],
    rules: restrictImports(NO_SCRIPTS, NO_NODE, noSibling("refund")),
  },
);
