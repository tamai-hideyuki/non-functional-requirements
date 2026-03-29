// NFR: 可観測性 — Pinoによる構造化JSONログ
// NFR: セキュリティ — 機密ヘッダーをログから秘匿

import pino, { type Logger, type LoggerOptions } from "pino";
import { config } from "../../config/index.js";

export const REDACTED_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
];

export function createLogger(
  overrides: LoggerOptions = {}
): Logger {
  return pino({
    level: overrides.level ?? config.LOG_LEVEL,
    redact: REDACTED_PATHS,
    serializers: {
      err: pino.stdSerializers.err,
    },
    // 本番はJSON形式、開発時は見やすい形式で出力
    ...(config.NODE_ENV === "development" && {
      transport: { target: "pino/file", options: { destination: 1 } },
    }),
    ...overrides,
  });
}

export const logger = createLogger();
