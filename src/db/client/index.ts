// NFR: パフォーマンス — WALモードで並行読み取り性能を向上
// NFR: 信頼性 — 外部キー制約の有効化、シャットダウン時の接続クリーンアップ

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { config } from "../../config/index.js";
import { createTables } from "../schema/index.js";
import { logger } from "../../lib/logger/index.js";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    // データディレクトリが存在することを確認
    const dir = dirname(config.DATABASE_URL);
    mkdirSync(dir, { recursive: true });

    db = new Database(config.DATABASE_URL);

    // パフォーマンス: WALモードで書き込み中も並行読み取りが可能
    db.pragma("journal_mode = WAL");
    // 信頼性: 参照整合性を強制
    db.pragma("foreign_keys = ON");
    // パフォーマンス: synchronous = NORMALは速度と安全性のバランスが良い
    db.pragma("synchronous = NORMAL");

    createTables(db);
    logger.info("Database initialized");
  }
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
    logger.info("Database connection closed");
  }
}
