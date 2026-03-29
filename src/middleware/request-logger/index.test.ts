import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";
import { requestLogger } from "./index.js";

// loggerモジュールのinfo呼び出しをスパイ
vi.mock("../../lib/logger/index.js", () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

type LogData = {
  method: string;
  path: string;
  status: number;
  durationMs: number;
  requestId: string;
};

describe("requestLogger middleware", () => {
  it("リクエストとレスポンスの詳細をログに記録する", async () => {
    const { logger } = await import("../../lib/logger/index.js");

    const app = new Hono<{ Variables: { requestId: string } }>();
    app.use("*", async (c, next) => {
      c.set("requestId", "test-request-id");
      await next();
    });
    app.use("*", requestLogger);
    app.get("/test", (c) => c.json({ ok: true }));

    await app.request("/test");

    expect(logger.info).toHaveBeenCalled();
    const call = vi.mocked(logger.info).mock.calls[0];
    const logData = call[0] as LogData;
    expect(logData.method).toBe("GET");
    expect(logData.path).toBe("/test");
    expect(logData.status).toBe(200);
    expect(typeof logData.durationMs).toBe("number");
    expect(logData.requestId).toBe("test-request-id");
  });
});
