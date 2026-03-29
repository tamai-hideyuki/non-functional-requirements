import { describe, it, expect } from "vitest";
import { shortenRequestSchema, codeParamSchema } from "./index.js";

describe("shortenRequestSchema", () => {
  it("有効なhttps URLを受け付ける", () => {
    const result = shortenRequestSchema.safeParse({ url: "https://example.com" });
    expect(result.success).toBe(true);
  });

  it("有効なhttp URLを受け付ける", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://example.com" });
    expect(result.success).toBe(true);
  });

  it("ftp URLを拒否する", () => {
    const result = shortenRequestSchema.safeParse({ url: "ftp://example.com" });
    expect(result.success).toBe(false);
  });

  it("URL以外の文字列を拒否する", () => {
    const result = shortenRequestSchema.safeParse({ url: "not a url" });
    expect(result.success).toBe(false);
  });

  it("2048文字を超えるURLを拒否する", () => {
    const longUrl = "https://example.com/" + "a".repeat(2048);
    const result = shortenRequestSchema.safeParse({ url: longUrl });
    expect(result.success).toBe(false);
  });

  // SSRF protection
  it("localhostを拒否する", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://localhost:8080" });
    expect(result.success).toBe(false);
  });

  it("127.x.x.xを拒否する", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://127.0.0.1" });
    expect(result.success).toBe(false);
  });

  it("10.x.x.xを拒否する（プライベートクラスA）", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://10.0.0.1" });
    expect(result.success).toBe(false);
  });

  it("172.16-31.x.xを拒否する（プライベートクラスB）", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://172.16.0.1" });
    expect(result.success).toBe(false);
  });

  it("192.168.x.xを拒否する（プライベートクラスC）", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://192.168.1.1" });
    expect(result.success).toBe(false);
  });

  it("169.254.x.xを拒否する（リンクローカル）", () => {
    const result = shortenRequestSchema.safeParse({ url: "http://169.254.1.1" });
    expect(result.success).toBe(false);
  });

  it("パブリックURLを受け付ける", () => {
    const result = shortenRequestSchema.safeParse({ url: "https://github.com" });
    expect(result.success).toBe(true);
  });

  // expiresIn
  it("有効なexpiresInを受け付ける", () => {
    const result = shortenRequestSchema.safeParse({ url: "https://example.com", expiresIn: 3600 });
    expect(result.success).toBe(true);
  });

  it("負のexpiresInを拒否する", () => {
    const result = shortenRequestSchema.safeParse({ url: "https://example.com", expiresIn: -1 });
    expect(result.success).toBe(false);
  });

  it("365日を超えるexpiresInを拒否する", () => {
    const result = shortenRequestSchema.safeParse({
      url: "https://example.com",
      expiresIn: 366 * 24 * 60 * 60,
    });
    expect(result.success).toBe(false);
  });

  it("expiresInの省略を許可する", () => {
    const result = shortenRequestSchema.safeParse({ url: "https://example.com" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.expiresIn).toBeUndefined();
    }
  });
});

describe("codeParamSchema", () => {
  it("有効な英数字コードを受け付ける", () => {
    expect(codeParamSchema.safeParse({ code: "abc123" }).success).toBe(true);
    expect(codeParamSchema.safeParse({ code: "XyZ789" }).success).toBe(true);
  });

  it("空のコードを拒否する", () => {
    expect(codeParamSchema.safeParse({ code: "" }).success).toBe(false);
  });

  it("特殊文字を含むコードを拒否する", () => {
    expect(codeParamSchema.safeParse({ code: "abc-123" }).success).toBe(false);
    expect(codeParamSchema.safeParse({ code: "abc_123" }).success).toBe(false);
    expect(codeParamSchema.safeParse({ code: "abc!@#" }).success).toBe(false);
  });

  it("20文字を超えるコードを拒否する", () => {
    expect(codeParamSchema.safeParse({ code: "a".repeat(21) }).success).toBe(false);
  });
});
