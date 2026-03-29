export type UrlRecord = {
  id: number;
  code: string;
  original_url: string;
  created_at: string;
  expires_at: string | null;
  click_count: number;
}

export type AuditLogRecord = {
  id: number;
  action: string;
  detail: string;
  ip_address: string;
  created_at: string;
}

export type ShortenResponse = {
  shortUrl: string;
  code: string;
  originalUrl: string;
  expiresAt: string | null;
}

export type ErrorResponse = {
  error: string;
  message: string;
  statusCode: number;
  requestId?: string;
}

export type HealthResponse = {
  status: "ok" | "error";
  timestamp: string;
  uptime: number;
}
