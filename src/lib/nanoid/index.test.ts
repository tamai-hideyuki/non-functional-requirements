import { describe, it, expect } from "vitest";
import { generateCode } from "./index.js";

const VALID_CHARS = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";

describe("generateCode", () => {
  it("7文字のコードを生成する", () => {
    const code = generateCode();
    expect(code).toHaveLength(7);
  });

  it("許可されたアルファベットのみ使用する", () => {
    for (let i = 0; i < 100; i++) {
      const code = generateCode();
      for (const char of code) {
        expect(VALID_CHARS).toContain(char);
      }
    }
  });

  it("紛らわしい文字（0, O, 1, l, I）を含まない", () => {
    for (let i = 0; i < 100; i++) {
      const code = generateCode();
      expect(code).not.toMatch(/[0O1lI]/);
    }
  });

  it("ユニークなコードを生成する", () => {
    const codes = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      codes.add(generateCode());
    }
    // 1000回生成して全てユニーク（衝突確率は極めて低い）
    expect(codes.size).toBe(1000);
  });
});
