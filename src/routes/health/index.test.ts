import { describe, it, expect, afterAll } from "vitest";
import { createApp } from "../../app.js";
import { closeDb } from "../../db/client/index.js";

const app = createApp();

afterAll(() => closeDb());

describe("Health endpoints", () => {
  it("GET /health がokを返す", async () => {
    const response= await app.request("/health");
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.timestamp).toBeDefined();
    expect(typeof body.uptime).toBe("number");
  });

  it("GET /health/ready がDB接続を確認する", async () => {
    const response= await app.request("/health/ready");
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.status).toBe("ok");
  });
});

describe("Security headers", () => {
  it("全てのセキュリティヘッダーが含まれる", async () => {
    const response= await app.request("/health");

    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("strict-transport-security")).toContain("max-age=");
    expect(response.headers.get("content-security-policy")).toBe(
      "default-src 'none'",
    );
    expect(response.headers.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(response.headers.get("x-request-id")).toBeDefined();
  });
});

describe("Metrics endpoint", () => {
  it("GET /metrics がPrometheus形式を返す", async () => {
    const response= await app.request("/metrics");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");

    const body = await response.text();
    expect(body).toContain("process_uptime_seconds");
    expect(body).toContain("nodejs_heap_used_bytes");
  });
});
