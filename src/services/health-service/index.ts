import { getDb } from "../../db/client/index.js";

type DbCheckRow = {
  ok: number;
};

export function checkDbReady(): boolean {
  const db = getDb();
  const result = db.prepare<[], DbCheckRow>("SELECT 1 as ok").get();
  return result?.ok === 1;
}
