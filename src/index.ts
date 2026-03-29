// NFR: 可用性 — グレースフルシャットダウン: 終了前に接続をドレイン
// NFR: 信頼性 — 起動時エラーでフェイルファスト、リソースの確実なクリーンアップ

import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { getDb, closeDb } from "./db/client/index.js";
import { logger } from "./lib/logger/index.js";

const app = createApp();

// 起動時にDBを初期化（DBに問題があれば即座にクラッシュ）
getDb();

const server = serve(
  { fetch: app.fetch, port: config.PORT, hostname: config.HOST },
  (info) => {
    logger.info(
      { port: info.port, host: config.HOST, env: config.NODE_ENV },
      `Server started on ${config.BASE_URL}`
    );
  }
);

// --- グレースフルシャットダウン ---
// NFR: 可用性 — 新規接続の受付を停止し、処理中のリクエストを完了させる
const SHUTDOWN_TIMEOUT_MS = 10_000;
let isShuttingDown = false;

function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ signal }, "Shutdown signal received, draining connections...");

  server.close(() => {
    logger.info("HTTP server closed");
    closeDb();
    logger.info("Shutdown complete");
    process.exit(0);
  });

  // グレースフルシャットダウンが時間内に完了しなければ強制終了
  setTimeout(() => {
    logger.error("Shutdown timeout exceeded, forcing exit");
    closeDb();
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
