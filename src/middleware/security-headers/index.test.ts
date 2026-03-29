import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { securityHeaders } from "./index.js";

function createTestApp() {
  const app = new Hono();
  app.use("*", securityHeaders);
  app.get("/", (c) => c.json({ ok: true }));
  return app;
}

describe("securityHeaders middleware", () => {
  it("X-Content-Type-Optionsを設定する", async () => {
    const response = await createTestApp().request("/");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("X-Frame-Optionsを設定する", async () => {
    const response = await createTestApp().request("/");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });

  it("Strict-Transport-Securityを設定する", async () => {
    const response = await createTestApp().request("/");
    expect(response.headers.get("strict-transport-security")).toBe(
      "max-age=31536000; includeSubDomains"
    );
  });

  it("Content-Security-Policyを設定する", async () => {
    const response = await createTestApp().request("/");
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'");
  });

  it("Referrer-Policyを設定する", async () => {
    const response = await createTestApp().request("/");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });

  it("Permissions-Policyを設定する", async () => {
    const response = await createTestApp().request("/");
    expect(response.headers.get("permissions-policy")).toBe(
      "camera=(), microphone=(), geolocation=()"
    );
  });
});
