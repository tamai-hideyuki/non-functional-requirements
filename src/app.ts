// NFR: 保守性 — Appファクトリでアプリ生成とサーバー起動を分離
// HTTPサーバーを起動せずにテストで同じアプリインスタンスを使用可能

import { Hono } from "hono";
import { requestId } from "./middleware/request-id/index.js";
import { requestLogger } from "./middleware/request-logger/index.js";
import { rateLimit } from "./middleware/rate-limit/index.js";
import { securityHeaders } from "./middleware/security-headers/index.js";
import { errorHandler } from "./middleware/error-handler/index.js";
import { incrementCounter, observeHistogram } from "./lib/metrics/index.js";
import { shorten } from "./routes/shorten/index.js";
import { redirect } from "./routes/redirect/index.js";
import { health } from "./routes/health/index.js";
import { metrics } from "./routes/metrics/index.js";

type Variables = {
  requestId: string;
};

export function createApp(): Hono<{ Variables: Variables }> {
  const app = new Hono<{ Variables: Variables }>();

  // ミドルウェアの順序が重要: ID付与 → ログ → セキュリティ → レートリミット
  app.use("*", requestId);
  app.use("*", requestLogger);
  app.use("*", securityHeaders);
  app.use("/api/*", rateLimit);

  // メトリクス収集ミドルウェア
  app.use("*", async (c, next) => {
    const start = performance.now();
    await next();
    const duration = (performance.now() - start) / 1000; // seconds
    incrementCounter(
      `http_requests_total{method="${c.req.method}",status="${c.res.status}"}`
    );
    observeHistogram("http_request_duration_seconds", duration);
  });

  // ルート
  app.route("/api/shorten", shorten);
  app.route("/health", health);
  app.route("/metrics", metrics);
  // リダイレクトは最後（/:code をキャッチするため）
  app.route("/", redirect);

  // グローバルエラーハンドラ
  app.onError(errorHandler);

  return app;
}
