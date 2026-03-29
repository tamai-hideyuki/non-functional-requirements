// NFR: セキュリティ — レートリミットによる不正利用の防止
// NFR: 可用性 — 過負荷からサービスを保護
// 注意: 本番環境ではRedisを使い、複数インスタンス間で分散レートリミットを実現すること

import { createMiddleware } from "hono/factory";
import { config } from "../../config/index.js";

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const store = new Map<string, RateLimitEntry>();

// NFR: パフォーマンス — 定期クリーンアップでメモリリークを防止
const CLEANUP_INTERVAL_MS = 60_000;
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now - entry.windowStart > config.RATE_LIMIT_WINDOW_MS) {
      store.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS).unref(); // unref() so this doesn't prevent graceful shutdown

export const rateLimit = createMiddleware(async (c, next) => {
  const ip =
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";

  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now - entry.windowStart > config.RATE_LIMIT_WINDOW_MS) {
    store.set(ip, { count: 1, windowStart: now });
  } else {
    entry.count++;
    if (entry.count > config.RATE_LIMIT_MAX) {
      const retryAfter = Math.ceil(
        (entry.windowStart + config.RATE_LIMIT_WINDOW_MS - now) / 1000
      );
      c.header("Retry-After", String(retryAfter));
      c.header("X-RateLimit-Limit", String(config.RATE_LIMIT_MAX));
      c.header("X-RateLimit-Remaining", "0");
      return c.json(
        { error: "Too Many Requests", message: "Rate limit exceeded" },
        429
      );
    }
  }

  const remaining = Math.max(
    0,
    config.RATE_LIMIT_MAX - (store.get(ip)?.count ?? 0)
  );
  c.header("X-RateLimit-Limit", String(config.RATE_LIMIT_MAX));
  c.header("X-RateLimit-Remaining", String(remaining));

  await next();
});
