import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { metrics } from "./index.js";

describe("GET /metrics", () => {
  it("Prometheusテキスト形式を返す", async () => {
    const app = new Hono();
    app.route("/metrics", metrics);

    const response = await app.request("/metrics");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");
  });

  it("プロセスメトリクスを含む", async () => {
    const app = new Hono();
    app.route("/metrics", metrics);

    const response = await app.request("/metrics");
    const body = await response.text();

    expect(body).toContain("process_uptime_seconds");
    expect(body).toContain("nodejs_heap_used_bytes");
    expect(body).toContain("nodejs_heap_total_bytes");
  });
});
