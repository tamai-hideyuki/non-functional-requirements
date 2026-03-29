import { describe, it, expect } from "vitest";
import { z } from "zod";

// configはモジュールロード時にprocess.envを読むため、
// スキーマ単体をテストする（configのインポートを避ける）
const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().default("localhost"),
  DATABASE_URL: z.string().default("./data/urls.db"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  BASE_URL: z.preprocess(
    (v) => (v === "" || v === undefined ? "http://localhost:3000" : v),
    z.url()
  ),
});

describe("configSchema", () => {
  it("環境変数が空の場合デフォルト値が適用される", () => {
    const result = configSchema.parse({});
    expect(result.PORT).toBe(3000);
    expect(result.HOST).toBe("localhost");
    expect(result.LOG_LEVEL).toBe("info");
    expect(result.NODE_ENV).toBe("development");
    expect(result.BASE_URL).toBe("http://localhost:3000");
  });

  it("PORTを文字列から数値に変換する", () => {
    const result = configSchema.parse({ PORT: "8080" });
    expect(result.PORT).toBe(8080);
  });

  it("不正なPORTを拒否する", () => {
    expect(() => configSchema.parse({ PORT: "99999" })).toThrow();
    expect(() => configSchema.parse({ PORT: "0" })).toThrow();
    expect(() => configSchema.parse({ PORT: "-1" })).toThrow();
  });

  it("不正なLOG_LEVELを拒否する", () => {
    const result = configSchema.safeParse({ LOG_LEVEL: "verbose" });
    expect(result.success).toBe(false);
  });

  it("不正なNODE_ENVを拒否する", () => {
    const result = configSchema.safeParse({ NODE_ENV: "staging" });
    expect(result.success).toBe(false);
  });

  it("不正なBASE_URLを拒否する", () => {
    const result = configSchema.safeParse({ BASE_URL: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("有効なBASE_URLを受け付ける", () => {
    const result = configSchema.parse({ BASE_URL: "https://short.example.com" });
    expect(result.BASE_URL).toBe("https://short.example.com");
  });

  it("空文字のBASE_URLにデフォルト値を適用する", () => {
    const result = configSchema.parse({ BASE_URL: "" });
    expect(result.BASE_URL).toBe("http://localhost:3000");
  });

  it("RATE_LIMIT_MAXを文字列から数値に変換する", () => {
    const result = configSchema.parse({ RATE_LIMIT_MAX: "50" });
    expect(result.RATE_LIMIT_MAX).toBe(50);
  });

  it("負のRATE_LIMIT_MAXを拒否する", () => {
    const result = configSchema.safeParse({ RATE_LIMIT_MAX: "-10" });
    expect(result.success).toBe(false);
  });
});
