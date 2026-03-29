// NFR: 可観測性 — リクエスト/レスポンスの構造化ログ（所要時間付き）

import { createMiddleware } from "hono/factory";
import { logger as log } from "../../lib/logger/index.js";

export const requestLogger = createMiddleware(async (c, next) => {
  const start = performance.now();
  const method = c.req.method;
  const path = c.req.path;

  await next();

  const duration = Math.round(performance.now() - start);
  const status = c.res.status;

  log.info(
    {
      requestId: c.get("requestId"),
      method,
      path,
      status,
      durationMs: duration,
      userAgent: c.req.header("user-agent"),
    },
    `${method} ${path} ${status} ${duration}ms`
  );
});
