import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createApp } from "../../app.js";
import { closeDb } from "../../db/client/index.js";

const app = createApp();

afterAll(() => closeDb());

describe("POST /api/shorten", () => {
  it("有効なURLを短縮できる", async () => {
    const response = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" }),
    });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.code).toBeDefined();
    expect(body.shortUrl).toContain(body.code);
    expect(body.originalUrl).toBe("https://example.com");
  });

  it("重複するURLには同じコードを返す（冪等性）", async () => {
    const request = {
      method: "POST" as const,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com/idempotent" }),
    };

    const response1 = await app.request("/api/shorten", request);
    const body1 = await response1.json();

    const response2 = await app.request("/api/shorten", {
      ...request,
      body: JSON.stringify({ url: "https://example.com/idempotent" }),
    });
    const body2 = await response2.json();

    expect(body1.code).toBe(body2.code);
  });

  it("不正なJSONを拒否する", async () => {
    const response = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not json",
    });

    expect(response.status).toBe(400);
  });

  it("プライベート/内部URLを拒否する（SSRF対策）", async () => {
    const response = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "http://127.0.0.1:8080/admin" }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.message).toContain("Private/internal");
  });

  it("HTTP以外のURLを拒否する", async () => {
    const response = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "ftp://example.com/file" }),
    });

    expect(response.status).toBe(400);
  });

  it("有効期限付きURLを受け付ける", async () => {
    const response = await app.request("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: "https://example.com/expiring",
        expiresIn: 3600,
      }),
    });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.expiresAt).toBeDefined();
  });
});
