import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes32, randomHex32 } from "./hex.ts";

describe("32-byte hex values", () => {
  it("round-trips 32 bytes through hex", () => {
    const hex = randomHex32();
    expect(hex).toMatch(/^[0-9a-f]{64}$/);
    expect(bytesToHex(hexToBytes32(hex))).toBe(hex);
  });

  it("keeps leading zeros and accepts capitals", () => {
    const bytes = hexToBytes32("00AB" + "0".repeat(60));
    expect([...bytes.slice(0, 3)]).toEqual([0x00, 0xab, 0x00]);
    expect(bytesToHex(bytes)).toBe("00ab" + "0".repeat(60));
  });

  it("rejects a value that is not exactly 32 bytes", () => {
    expect(() => hexToBytes32("ab")).toThrow("32 bytes");
    expect(() => hexToBytes32("g".repeat(64))).toThrow("32 bytes");
  });

  it("generates a different value on every call", () => {
    expect(randomHex32()).not.toBe(randomHex32());
  });
});
