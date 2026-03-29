// NFR: 信頼性 — 全ての未処理エラーをキャッチ
// NFR: セキュリティ — 本番環境ではクライアントにスタックトレースを漏洩しない

import type { ErrorHandler } from "hono";
import { logger } from "../../lib/logger/index.js";
import { config } from "../../config/index.js";
import { incrementCounter } from "../../lib/metrics/index.js";

export const errorHandler: ErrorHandler = (err, c) => {
  const requestId = c.get("requestId") as string | undefined;

  logger.error(
    { err, requestId, method: c.req.method, path: c.req.path },
    "Unhandled error"
  );

  incrementCounter("http_errors_total");

  const statusCode = "status" in err && typeof err.status === "number" ? err.status : 500;

  return c.json(
    {
      error: statusCode >= 500 ? "Internal Server Error" : "Bad Request",
      message:
        config.NODE_ENV === "production" && statusCode >= 500
          ? "An unexpected error occurred"
          : err.message,
      statusCode,
      requestId,
    },
    statusCode as any
  );
};
