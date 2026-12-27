import { ESLint, Linter } from "eslint";
import { describe, expect, it } from "vitest";

const BOUNDARY_RULES = ["no-restricted-imports", "no-restricted-globals"];

const eslint = new ESLint();

/**
 * Runs only the boundary rules that apply to `file`. The file does not have to exist, so
 * the direction is enforced for a module before its first line is written.
 */
async function violations(file: string, code: string): Promise<string[]> {
  const config = await eslint.calculateConfigForFile(file);
  const rules = Object.fromEntries(
    Object.entries(config?.rules ?? {}).filter(([name]) => BOUNDARY_RULES.includes(name)),
  );
  return new Linter().verify(code, { rules }).map((message) => message.ruleId ?? message.message);
}

const CORE = "packages/core/src/amount/amount.ts";
const NETWORK = "packages/stellar/src/network/client.ts";
const REFUND = "packages/stellar/src/refund/settle.ts";
const FIRST_DAYS = "packages/stellar/src/first-days/pay.ts";

describe("import boundaries", () => {
  it.each([
    ["core → stellar package", CORE, "@arrivalpay/stellar"],
    ["core → stellar by path", CORE, "../../../stellar/src/index.ts"],
    ["core → scripts", CORE, "../../../../scripts/demo.ts"],
    ["core → Node module", CORE, "node:fs"],
    ["core → Node module without prefix", CORE, "fs"],
    ["core → full Stellar SDK, which contains network clients", CORE, "@stellar/stellar-sdk"],
    ["core → Stellar SDK RPC client", CORE, "@stellar/stellar-sdk/rpc"],
    ["stellar → Node module", NETWORK, "node:fs"],
    ["refund → Node module", REFUND, "crypto"],
    ["stellar → scripts", NETWORK, "../../../../scripts/demo.ts"],
    ["refund → first-days", REFUND, "../first-days/pay.ts"],
    ["first-days → refund", FIRST_DAYS, "../refund/settle.ts"],
    ["refund → package index, which re-exports first-days", REFUND, "../index.ts"],
    ["refund → scripts", REFUND, "../../../../scripts/demo.ts"],
  ])(
    "rejects %s",
    async (_name, file, target) => {
      expect(await violations(file, `import "${target}";`)).toEqual(["no-restricted-imports"]);
      // Loading the ESLint settings for the first time takes long on a busy computer.
    },
    60_000,
  );

  it.each(["fetch('/')", "Buffer.from('a')", "process.exit()"])(
    "rejects %s in core, which must also run in a browser",
    async (code) => {
      expect(await violations(CORE, code)).toEqual(["no-restricted-globals"]);
    },
  );

  it.each(["Buffer.from('a')", "process.exit()"])("rejects %s in stellar too", async (code) => {
    expect(await violations(REFUND, code)).toEqual(["no-restricted-globals"]);
  });

  it.each([
    ["stellar → core", NETWORK, "@arrivalpay/core"],
    ["refund → network", REFUND, "../network/client.ts"],
    ["first-days → accounts", FIRST_DAYS, "../accounts/account.ts"],
    ["core → its own modules", CORE, "../format/format.ts"],
    ["core → Stellar SDK types without network", CORE, "@stellar/stellar-sdk/base"],
    ["stellar → full Stellar SDK", NETWORK, "@stellar/stellar-sdk"],
    ["scripts → stellar", "scripts/demo.ts", "@arrivalpay/stellar"],
  ])("allows %s", async (_name, file, target) => {
    expect(await violations(file, `import "${target}";`)).toEqual([]);
  });
});
