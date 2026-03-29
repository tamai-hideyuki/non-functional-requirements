import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { errorHandler } from "./index.js";

// loggerをモック
vi.mock("../../lib/logger/index.js", () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// metricsをモック
vi.mock("../../lib/metrics/index.js", () => ({
  incrementCounter: vi.fn(),
}));

function createTestApp() {
  const app = new Hono<{ Variables: { requestId: string } }>();
  app.use("*", async (c, next) => {
    c.set("requestId", "test-request-id");
    await next();
  });
  app.onError(errorHandler);
  return app;
}

describe("errorHandler middleware", () => {
  it("不明なエラーに対して500を返す", async () => {
    const app = createTestApp();
    app.get("/", () => {
      throw new Error("something broke");
    });

    const response = await app.request("/");
    expect(response.status).toBe(500);

    const body = await response.json();
    expect(body.error).toBe("Internal Server Error");
    expect(body.requestId).toBe("test-request-id");
    expect(body.statusCode).toBe(500);
  });

  it("HTTPExceptionのステータスコードを使用する", async () => {
    const app = createTestApp();
    app.get("/", () => {
      throw new HTTPException(404, { message: "Not found" });
    });

    const response = await app.request("/");
    expect(response.status).toBe(404);

    const body = await response.json();
    expect(body.statusCode).toBe(404);
  });

  it("エラーをログに記録する", async () => {
    const { logger } = await import("../../lib/logger/index.js");
    const app = createTestApp();
    app.get("/", () => {
      throw new Error("test error");
    });

    await app.request("/");
    expect(logger.error).toHaveBeenCalled();
  });

  it("エラーカウンターをインクリメントする", async () => {
    const { incrementCounter } = await import("../../lib/metrics/index.js");
    const app = createTestApp();
    app.get("/", () => {
      throw new Error("test error");
    });

    await app.request("/");
    expect(incrementCounter).toHaveBeenCalledWith("http_errors_total");
  });
});
