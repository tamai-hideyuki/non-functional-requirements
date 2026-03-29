import { describe, it, expect } from "vitest";
import pino from "pino";
import { Writable } from "node:stream";
import { createLogger, REDACTED_PATHS } from "./index.js";

type LogLine = Record<string, unknown>;

type RequestLog = {
  headers: Record<string, unknown>;
};

type ErrorLog = {
  message: string;
  stack: string;
  type: string;
};

/** Pinoの出力をキャプチャするヘルパー */
function captureLogger() {
  const lines: LogLine[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      lines.push(JSON.parse(chunk.toString()));
      callback();
    },
  });
  // transport を無効化し、カスタムstreamに書き込む
  const log = pino({ level: "trace", redact: REDACTED_PATHS }, stream);
  return { log, lines };
}

describe("logger", () => {
  it("指定したレベルでロガーを作成する", () => {
    const log = createLogger({ level: "warn" });
    expect(log.level).toBe("warn");
  });

  it("デフォルトでconfigのLOG_LEVELを使用する", () => {
    const log = createLogger();
    // テスト環境では LOG_LEVEL=fatal (vitest.config.ts)
    expect(log.level).toBe("fatal");
  });

  it("期待されるフィールドを含む構造化JSONを出力する", () => {
    const { log, lines } = captureLogger();

    log.info({ requestId: "abc-123" }, "test message");

    expect(lines).toHaveLength(1);
    expect(lines[0].msg).toBe("test message");
    expect(lines[0].requestId).toBe("abc-123");
    expect(lines[0].level).toBe(30); // pino info level
    expect(lines[0].time).toBeDefined();
  });

  it("authorizationヘッダーを秘匿化する", () => {
    const { log, lines } = captureLogger();

    log.info({ req: { headers: { authorization: "Bearer secret-token" } } }, "with auth");

    expect(lines).toHaveLength(1);
    const { headers } = lines[0].req as RequestLog;
    expect(headers.authorization).toBe("[Redacted]");
  });

  it("cookieヘッダーを秘匿化する", () => {
    const { log, lines } = captureLogger();

    log.info({ req: { headers: { cookie: "session=abc123" } } }, "with cookie");

    expect(lines).toHaveLength(1);
    const { headers } = lines[0].req as RequestLog;
    expect(headers.cookie).toBe("[Redacted]");
  });

  it("機密でないヘッダーは秘匿化しない", () => {
    const { log, lines } = captureLogger();

    log.info({ req: { headers: { "content-type": "application/json" } } }, "safe header");

    expect(lines).toHaveLength(1);
    const { headers } = lines[0].req as RequestLog;
    expect(headers["content-type"]).toBe("application/json");
  });

  it("エラーをスタックトレース付きでシリアライズする", () => {
    const { log, lines } = captureLogger();

    log.error({ err: new Error("something broke") }, "error occurred");

    expect(lines).toHaveLength(1);
    const error = lines[0].err as ErrorLog;
    expect(error.message).toBe("something broke");
    expect(error.type).toBe("Error");
    expect(error.stack).toBeDefined();
  });

  it("ログレベルによるフィルタリングが機能する", () => {
    const lines: LogLine[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        lines.push(JSON.parse(chunk.toString()));
        callback();
      },
    });
    const log = pino({ level: "error" }, stream);

    log.debug("should be filtered");
    log.info("should be filtered");
    log.warn("should be filtered");
    log.error("should appear");

    expect(lines).toHaveLength(1);
    expect(lines[0].msg).toBe("should appear");
  });
});
