// NFR: セキュリティ — 一般的な攻撃に対してHTTPレスポンスヘッダーを強化

import { createMiddleware } from "hono/factory";

export const securityHeaders = createMiddleware(async (c, next) => {
  await next();

  // MIMEタイプスニッフィングを防止（content-type不一致によるXSS対策）
  c.header("X-Content-Type-Options", "nosniff");

  // クリックジャッキングを防止
  c.header("X-Frame-Options", "DENY");

  // HSTS有効化（本番環境でHTTPSを強制）
  c.header(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );

  // リソースの読み込みを制限
  c.header("Content-Security-Policy", "default-src 'none'");

  // リファラー情報の漏洩を制御
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");

  // APIに不要なブラウザ機能を無効化
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
});
