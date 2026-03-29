// NFR: 可用性 — オーケストレータ（K8s）向けのliveness/readinessプローブ
// NFR: 可観測性 — 監視のためにサービス状態を公開

import { Hono } from "hono";
import { checkDbReady } from "../../services/health-service/index.js";
import type { HealthResponse } from "../../types/index.js";

const health = new Hono();

// Liveness: プロセスは生きているか？
health.get("/", (c) => {
  return c.json<HealthResponse>({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  });
});

// Readiness: リクエストを処理できる状態か？（DB接続を確認）
health.get("/ready", (c) => {
  try {
    if (!checkDbReady()) throw new Error("DB check failed");

    return c.json<HealthResponse>({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    });
  } catch {
    return c.json<HealthResponse>(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
      },
      503
    );
  }
});

export { health };
