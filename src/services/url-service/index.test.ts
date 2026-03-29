import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { shortenUrl, resolveUrl, writeAuditLog } from "./index.js";
import { getDb, closeDb } from "../../db/client/index.js";

type AuditRow = {
  action: string;
  detail: string;
  ip_address: string;
};

beforeEach(() => {
  // テストごとにテーブルをクリアして独立性を担保
  const db = getDb();
  db.exec("DELETE FROM urls");
  db.exec("DELETE FROM audit_log");
});

afterAll(() => closeDb());

describe("shortenUrl", () => {
  it("短縮URLを作成してコードを返す", () => {
    const result = shortenUrl("https://example.com");

    expect(result.code).toBeDefined();
    expect(result.code.length).toBeGreaterThanOrEqual(1);
    expect(result.shortUrl).toContain(result.code);
    expect(result.expiresAt).toBeNull();
  });

  it("同じURLに対して同じコードを返す（冪等性）", () => {
    const first = shortenUrl("https://example.com/idempotent");
    const second = shortenUrl("https://example.com/idempotent");

    expect(first.code).toBe(second.code);
    expect(first.shortUrl).toBe(second.shortUrl);
  });

  it("異なるURLには異なるコードを生成する", () => {
    const a = shortenUrl("https://example.com/a");
    const b = shortenUrl("https://example.com/b");

    expect(a.code).not.toBe(b.code);
  });

  it("expiresInを指定した場合expiresAtが設定される", () => {
    const before = Date.now();
    const result = shortenUrl("https://example.com/expiring", 3600);
    const after = Date.now();

    expect(result.expiresAt).not.toBeNull();
    // SQLite format "YYYY-MM-DD HH:MM:SS" is UTC, append Z for correct parsing
    const expiresAtMs = new Date(result.expiresAt + "Z").getTime();
    // expiresAt should be ~1 hour from now
    expect(expiresAtMs).toBeGreaterThanOrEqual(before + 3600 * 1000 - 1000);
    expect(expiresAtMs).toBeLessThanOrEqual(after + 3600 * 1000 + 1000);
  });

  it("expiresInを省略した場合expiresAtがnullになる", () => {
    const result = shortenUrl("https://example.com/no-expiry");
    expect(result.expiresAt).toBeNull();
  });
});

describe("resolveUrl", () => {
  it("有効なコードから元のURLを解決できる", () => {
    const { code } = shortenUrl("https://example.com/resolve");
    const result = resolveUrl(code);

    expect(result).not.toBeNull();
    expect(result?.originalUrl).toBe("https://example.com/resolve");
    expect(result?.clickCount).toBe(1);
  });

  it("解決するたびにクリック数がインクリメントされる", () => {
    const { code } = shortenUrl("https://example.com/clicks");

    resolveUrl(code);
    resolveUrl(code);
    const result = resolveUrl(code);

    expect(result?.clickCount).toBe(3);
  });

  it("存在しないコードにはnullを返す", () => {
    const result = resolveUrl("nonexistent");
    expect(result).toBeNull();
  });

  it("有効期限切れのURLにはnullを返す", () => {
    // Insert a URL that's already expired (SQLite datetime format: YYYY-MM-DD HH:MM:SS)
    const db = getDb();
    const pastDate = new Date(Date.now() - 60_000)
      .toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
    db.prepare(
      "INSERT INTO urls (code, original_url, expires_at) VALUES (?, ?, ?)"
    ).run("expired1", "https://example.com/expired", pastDate);

    const result = resolveUrl("expired1");
    expect(result).toBeNull();
  });

  it("有効期限内のURLは正常に解決できる", () => {
    const db = getDb();
    const futureDate = new Date(Date.now() + 3_600_000)
      .toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
    db.prepare(
      "INSERT INTO urls (code, original_url, expires_at) VALUES (?, ?, ?)"
    ).run("future1", "https://example.com/future", futureDate);

    const result = resolveUrl("future1");
    expect(result).not.toBeNull();
    expect(result?.originalUrl).toBe("https://example.com/future");
  });
});

describe("writeAuditLog", () => {
  it("audit_logにレコードを挿入する", () => {
    writeAuditLog("shorten", '{"url":"https://example.com"}', "192.168.1.1");

    const db = getDb();
    const row = db
      .prepare<[string], AuditRow>("SELECT * FROM audit_log WHERE action = ?")
      .get("shorten");

    expect(row).toBeDefined();
    expect(row?.action).toBe("shorten");
    expect(row?.detail).toBe('{"url":"https://example.com"}');
    expect(row?.ip_address).toBe("192.168.1.1");
  });
});
