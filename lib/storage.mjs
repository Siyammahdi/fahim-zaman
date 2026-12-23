import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

export const local = path.resolve(process.env.PORTFOLIO_DATA || 'data');
export const media = path.join(local, 'uploads');
export const rand = () => randomBytes(32).toString('hex');
export const derive = (value, salt) =>
  promisify(scrypt)(value, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
const pool = (globalThis.fzDatabases ??= new Map());
export function database() {
  if (!pool.has(local)) {
    mkdirSync(media, { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(path.join(local, 'portfolio.sqlite'));
    db.exec(`PRAGMA busy_timeout=5000;
   PRAGMA journal_mode=WAL;
   CREATE TABLE IF NOT EXISTS account(id INTEGER PRIMARY KEY,login TEXT,salt TEXT,hash TEXT,first INTEGER);
   CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expires INTEGER,salt TEXT);
   CREATE TABLE IF NOT EXISTS content(id INTEGER PRIMARY KEY,body TEXT);
   CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY, name TEXT,email TEXT,details TEXT,created TEXT,seen INTEGER DEFAULT 0,delivery TEXT);
   CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, private INTEGER);`);
    pool.set(local, db);
  }
  return pool.get(local);
}
export const sql = (q) => database().prepare(q);
export const account = () => sql('SELECT * FROM account WHERE id=1').get();
export async function credentials(user, pass, first = 0, prior) {
  const salt = rand(),
    key = await derive(pass, salt);
  const db = database();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (prior && account()?.salt !== prior) throw Error('Login changed.');
    sql('INSERT OR REPLACE INTO account VALUES(1,?,?,?,?)').run(user, salt, key.toString('hex'), first);
    sql('DELETE FROM sessions').run();
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
