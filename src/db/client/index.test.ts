import { describe, it, expect, afterAll } from "vitest";
import { getDb, closeDb } from "./index.js";

afterAll(() => closeDb());

type PragmaRow<T extends string> = Record<T, string | number>;
type TableRow = { name: string };

describe("database client", () => {
  it("データベースインスタンスを返す", () => {
    const db = getDb();
    expect(db).toBeDefined();
  });

  it("複数回呼び出しても同じインスタンスを返す（シングルトン）", () => {
    const db1 = getDb();
    const db2 = getDb();
    expect(db1).toBe(db2);
  });

  it("WALジャーナルモードが有効になっている", () => {
    const db = getDb();
    const result = db.pragma("journal_mode") as PragmaRow<"journal_mode">[];
    expect(result[0].journal_mode).toBe("wal");
  });

  it("外部キー制約が有効になっている", () => {
    const db = getDb();
    const result = db.pragma("foreign_keys") as PragmaRow<"foreign_keys">[];
    expect(result[0].foreign_keys).toBe(1);
  });

  it("urlsテーブルが作成されている", () => {
    const db = getDb();
    const table = db
      .prepare<[], TableRow>("SELECT name FROM sqlite_master WHERE type='table' AND name='urls'")
      .get();
    expect(table).toBeDefined();
    expect(table?.name).toBe("urls");
  });

  it("audit_logテーブルが作成されている", () => {
    const db = getDb();
    const table = db
      .prepare<[], TableRow>("SELECT name FROM sqlite_master WHERE type='table' AND name='audit_log'")
      .get();
    expect(table).toBeDefined();
    expect(table?.name).toBe("audit_log");
  });

  it("クエリを実行できる", () => {
    const db = getDb();
    const result = db.prepare<[], { ok: number }>("SELECT 1 as ok").get();
    expect(result?.ok).toBe(1);
  });
});
