import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
const pg = process.env.DATABASE_URL ? (await import("pg")).default : null;
let dir = process.env.DATA_DIR || "data/private";
mkdirSync(dir, { recursive: true, mode: 0o700 });
let path = dir + "/master";
if (!existsSync(path)) writeFileSync(path, randomBytes(32), { mode: 0o600 });
const key = readFileSync(path);
export function seal(text) {
  let iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", key, iv);
  return Buffer.concat([
    iv,
    c.update(text),
    c.final(),
    c.getAuthTag(),
  ]).toString("base64");
}
export function open(data) {
  let b = Buffer.from(data, "base64"),
    c = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
  c.setAuthTag(b.subarray(-16));
  return Buffer.concat([c.update(b.subarray(12, -16)), c.final()]).toString();
}
const pool = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
  : null;
const local = pool ? null : new DatabaseSync(dir + "/wordflow.db");
export async function sql(query, ...args) {
  if (pool) return (await pool.query(query, args)).rows;
  return local.prepare(query.replace(/\$\d+/g, "?")).all(...args);
}
for (const q of readFileSync(
  new URL("./schema.sql", import.meta.url),
  "utf8",
).split(";"))
  if (q.trim()) await sql(q);
export const put = (table, id, data) =>
  sql(
    "INSERT INTO " +
      table +
      " (id,data) VALUES ($1,$2) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
    id,
    JSON.stringify(data),
  );
export const get = async (table, id) =>
  JSON.parse(
    (await sql("SELECT data FROM " + table + " WHERE id=$1", id))[0]?.data ||
      "null",
  );
