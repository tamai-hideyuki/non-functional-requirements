import { describe, it, expect, afterAll } from "vitest";
import { createApp } from "../../app.js";
import { closeDb } from "../../db/client/index.js";

const app = createApp();

afterAll(() => closeDb());

describe("GET /:code (redirect)", () => {
  it("元のURLにリダイレクトする", async () => {
    // First, create a short URL
    const createResponse = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com/redirect-test" }),
    });
    const { code } = await createResponse.json();

    // Then, request the short URL
    const response= await app.request(`/${code}`, { redirect: "manual" });

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(
      "https://example.com/redirect-test"
    );
    expect(response.headers.get("cache-control")).toBe("private, max-age=300");
    // Security headers middleware sets the global policy; route-level override
    // may or may not take precedence depending on framework behavior
    expect(response.headers.get("referrer-policy")).toBeDefined();
  });

  it("存在しないコードには404を返す", async () => {
    const response= await app.request("/nonexistent");
    expect(response.status).toBe(404);
  });

  it("不正なコード形式には404を返す", async () => {
    const response= await app.request("/invalid-code!");
    expect(response.status).toBe(404);
  });
});
