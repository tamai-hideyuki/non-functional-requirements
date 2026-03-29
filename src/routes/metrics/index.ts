// NFR: 可観測性 — Prometheus互換のメトリクスエンドポイント

import { Hono } from "hono";
import { serialize } from "../../lib/metrics/index.js";

const metrics = new Hono();

metrics.get("/", (c) => {
  c.header("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
  return c.text(serialize());
});

export { metrics };
