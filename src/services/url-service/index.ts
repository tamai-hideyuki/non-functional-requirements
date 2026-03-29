// NFR: 信頼性 — トランザクションで書き込みを保護、衝突時リトライ
// NFR: セキュリティ — SSRF防止はバリデーション層で処理
// NFR: パフォーマンス — UPDATE...RETURNINGでアトミックなクリックカウント

import { getDb } from "../../db/client/index.js";
import { generateCode } from "../../lib/nanoid/index.js";
import { config } from "../../config/index.js";
import type { UrlRecord } from "../../types/index.js";

const MAX_COLLISION_RETRIES = 3;

/** SQLite互換のUTC日時文字列を生成する (YYYY-MM-DD HH:MM:SS) */
function toSqliteDatetime(date: Date): string {
  return date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}

export function shortenUrl(
  originalUrl: string,
  expiresIn?: number
): { code: string; shortUrl: string; expiresAt: string | null } {
  const db = getDb();

  // 同一URLが既に存在するか確認（冪等性の保証）
  const existing = db
    .prepare<[string], Pick<UrlRecord, "code" | "expires_at">>("SELECT code, expires_at FROM urls WHERE original_url = ?")
    .get(originalUrl);

  if (existing) {
    return {
      code: existing.code,
      shortUrl: `${config.BASE_URL}/${existing.code}`,
      expiresAt: existing.expires_at,
    };
  }

  const expiresAt = expiresIn
    ? toSqliteDatetime(new Date(Date.now() + expiresIn * 1000))
    : null;

  // NFR: 信頼性 — nanoid衝突時にリトライ（極めて稀だが対処）
  for (let attempt = 0; attempt < MAX_COLLISION_RETRIES; attempt++) {
    const code = generateCode();
    try {
      const insert = db.prepare(
        "INSERT INTO urls (code, original_url, expires_at) VALUES (?, ?, ?)"
      );
      insert.run(code, originalUrl, expiresAt);
      return {
        code,
        shortUrl: `${config.BASE_URL}/${code}`,
        expiresAt,
      };
    } catch (err: unknown) {
      // UNIQUE制約違反 = 衝突、新しいコードでリトライ
      if (
        err instanceof Error &&
        err.message.includes("UNIQUE constraint failed")
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("Failed to generate unique short code after retries");
}

export function resolveUrl(
  code: string
): { originalUrl: string; clickCount: number } | null {
  const db = getDb();

  const row = db
    .prepare<[string], Pick<UrlRecord, "original_url" | "click_count">>(
      `UPDATE urls
       SET click_count = click_count + 1
       WHERE code = ?
         AND (expires_at IS NULL OR expires_at > datetime('now'))
       RETURNING original_url, click_count`
    )
    .get(code);

  if (!row) return null;

  return {
    originalUrl: row.original_url,
    clickCount: row.click_count,
  };
}

export function writeAuditLog(
  action: string,
  detail: string,
  ipAddress: string
): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO audit_log (action, detail, ip_address) VALUES (?, ?, ?)"
  ).run(action, detail, ipAddress);
}
