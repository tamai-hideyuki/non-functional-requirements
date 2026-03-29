// NFR: 可観測性 — 分散トレーシング用のユニークなリクエストID
// 受信したX-Request-Idを伝播するか、新しいIDを生成する

import { createMiddleware } from "hono/factory";
import { randomUUID } from "node:crypto";

export const requestId = createMiddleware(async (c, next) => {
  const id = c.req.header("x-request-id") ?? randomUUID();
  c.set("requestId", id);
  c.header("X-Request-Id", id);
  await next();
});
