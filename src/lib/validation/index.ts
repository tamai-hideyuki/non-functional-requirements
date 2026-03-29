// NFR: セキュリティ — Zodによるシステム境界での入力バリデーション

import { z } from "zod";

export const shortenRequestSchema = z.object({
  url: z
    .string()
    .url("Invalid URL format")
    .max(2048, "URL must be 2048 characters or less")
    .refine(
      (url) => {
        try {
          const parsed = new URL(url);
          return ["http:", "https:"].includes(parsed.protocol);
        } catch {
          return false;
        }
      },
      { message: "Only http and https URLs are allowed" }
    )
    .refine(
      (url) => {
        // NFR: セキュリティ — SSRF防止: プライベート/内部IPをブロック
        try {
          const { hostname } = new URL(url);
          const privatePatterns = [
            /^localhost$/i,
            /^127\./,
            /^10\./,
            /^172\.(1[6-9]|2\d|3[01])\./,
            /^192\.168\./,
            /^0\./,
            /^169\.254\./, // link-local
            /^\[::1\]$/, // IPv6 loopback
            /^\[fc/i, // IPv6 unique local
            /^\[fd/i,
            /^\[fe80:/i, // IPv6 link-local
          ];
          return !privatePatterns.some((p) => p.test(hostname));
        } catch {
          return false;
        }
      },
      { message: "Private/internal URLs are not allowed" }
    ),
  expiresIn: z
    .number()
    .int()
    .positive()
    .max(365 * 24 * 60 * 60, "Expiration must be within 365 days")
    .optional(),
});

export const codeParamSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(20)
    .regex(/^[a-zA-Z0-9]+$/, "Invalid short code format"),
});

export type ShortenRequest = z.infer<typeof shortenRequestSchema>;
