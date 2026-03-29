// NFR: パフォーマンス — 301リダイレクトとキャッシュヘッダーでブラウザキャッシュを活用
// NFR: セキュリティ — リダイレクト時のリファラーポリシー

import { Hono } from "hono";
import { codeParamSchema } from "../../lib/validation/index.js";
import { resolveUrl } from "../../services/url-service/index.js";
import { incrementCounter } from "../../lib/metrics/index.js";

const redirect = new Hono();

redirect.get("/:code", (c) => {
  const parsed = codeParamSchema.safeParse({ code: c.req.param("code") });
  if (!parsed.success) {
    return c.json({ error: "Not Found", message: "Invalid code" }, 404);
  }

  const result = resolveUrl(parsed.data.code);
  if (!result) {
    return c.json({ error: "Not Found", message: "URL not found or expired" }, 404);
  }

  incrementCounter("redirects_total");

  // ブラウザに5分間リダイレクトをキャッシュさせる
  c.header("Cache-Control", "private, max-age=300");
  c.header("Referrer-Policy", "no-referrer");

  return c.redirect(result.originalUrl, 301);
});

export { redirect };
