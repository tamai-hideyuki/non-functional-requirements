// NFR: セキュリティ — 入力バリデーション、監査ログ
// NFR: 互換性 — 適切なHTTPステータスコード、構造化JSONレスポンス

import { Hono } from "hono";
import { shortenRequestSchema } from "../../lib/validation/index.js";
import { shortenUrl, writeAuditLog } from "../../services/url-service/index.js";
import { incrementCounter } from "../../lib/metrics/index.js";
import type { ShortenResponse, ErrorResponse } from "../../types/index.js";

const shorten = new Hono();

shorten.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);

  if (!body) {
    return c.json<ErrorResponse>(
      { error: "Bad Request", message: "Invalid JSON body", statusCode: 400 },
      400
    );
  }

  const parsed = shortenRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((i) => i.message)
      .join("; ");
    return c.json<ErrorResponse>(
      { error: "Validation Error", message, statusCode: 400 },
      400
    );
  }

  const { url, expiresIn } = parsed.data;
  const result = shortenUrl(url, expiresIn);

  // NFR: コンプライアンス — 監査証跡
  const ip =
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  writeAuditLog("shorten", JSON.stringify({ url, code: result.code }), ip);

  incrementCounter("urls_created_total");

  return c.json<ShortenResponse>(
    {
      shortUrl: result.shortUrl,
      code: result.code,
      originalUrl: url,
      expiresAt: result.expiresAt,
    },
    201
  );
});

export { shorten };
