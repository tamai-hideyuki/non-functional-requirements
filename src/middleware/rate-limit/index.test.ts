import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { rateLimit } from "./index.js";
import { config } from "../../config/index.js";

function createTestApp() {
  const app = new Hono();
  app.use("*", rateLimit);
  app.get("/", (c) => c.json({ ok: true }));
  return app;
}

describe("rateLimit middleware", () => {
  it("制限内のリクエストを許可する", async () => {
    const app = createTestApp();
    const response = await app.request("/", {
      headers: { "X-Forwarded-For": "1.1.1.1" },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("x-ratelimit-limit")).toBe(
      String(config.RATE_LIMIT_MAX),
    );
    expect(Number(response.headers.get("x-ratelimit-remaining"))).toBeGreaterThan(0);
  });

  it("レートリミット超過時に429を返す", async () => {
    const app = createTestApp();
    const ip = "rate-limit-test-ip";

    // 制限を超えるまでリクエスト
    for (let i = 0; i <= config.RATE_LIMIT_MAX; i++) {
      await app.request("/", {
        headers: { "X-Forwarded-For": ip },
      });
    }

    const response = await app.request("/", {
      headers: { "X-Forwarded-For": ip },
    });

    expect(response.status).toBe(429);
    const body = await response.json();
    expect(body.error).toBe("Too Many Requests");
    expect(response.headers.get("retry-after")).toBeDefined();
    expect(response.headers.get("x-ratelimit-remaining")).toBe("0");
  });

  it("異なるIPを独立して追跡する", async () => {
    const app = createTestApp();

    const response1 = await app.request("/", {
      headers: { "X-Forwarded-For": "ip-a" },
    });
    const response2 = await app.request("/", {
      headers: { "X-Forwarded-For": "ip-b" },
    });

    // 両方とも制限内
    expect(response1.status).toBe(200);
    expect(response2.status).toBe(200);
  });
});
