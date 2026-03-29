import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { requestId } from "./index.js";

function createTestApp() {
  const app = new Hono<{ Variables: { requestId: string } }>();
  app.use("*", requestId);
  app.get("/", (c) => c.json({ requestId: c.get("requestId") }));
  return app;
}

describe("requestId middleware", () => {
  it("リクエストIDが未指定の場合に生成する", async () => {
    const app = createTestApp();
    const response= await app.request("/");

    expect(response.status).toBe(200);
    const id = response.headers.get("x-request-id");
    expect(id).toBeDefined();
    expect(id!.length).toBeGreaterThan(0);

    const body = await response.json();
    expect(body.requestId).toBe(id);
  });

  it("既存のX-Request-Idヘッダーを引き継ぐ", async () => {
    const app = createTestApp();
    const response= await app.request("/", {
      headers: { "X-Request-Id": "custom-id-123" },
    });

    expect(response.headers.get("x-request-id")).toBe("custom-id-123");
    const body = await response.json();
    expect(body.requestId).toBe("custom-id-123");
  });

  it("リクエストごとにユニークなIDを生成する", async () => {
    const app = createTestApp();
    const response1 = await app.request("/");
    const response2 = await app.request("/");

    const id1 = response1.headers.get("x-request-id");
    const id2 = response2.headers.get("x-request-id");
    expect(id1).not.toBe(id2);
  });
});
