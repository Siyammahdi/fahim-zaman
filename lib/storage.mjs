import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

// Storage has two modes:
// - Turso (hosted libSQL) when TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are
//   set. This is the production mode on Vercel, where the filesystem is
//   ephemeral and a local database file would lose edits.
// - A local libSQL file otherwise, so local development, the test suite and
//   a deploy without env vars keep working exactly as before. The file lives
//   in PORTFOLIO_DATA (default ./data, or /tmp on Vercel).
const tursoUrl = process.env.TURSO_DATABASE_URL?.trim() || '';
const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim() || '';
export const tursoConfigured = () => Boolean(tursoUrl && tursoToken);
export const blobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());

const configured = process.env.PORTFOLIO_DATA?.trim();
const fallbackDir = path.join(tmpdir(), 'fahim-zaman-data');
export const local = path.resolve(configured || (process.env.VERCEL ? fallbackDir : 'data'));
export const media = path.join(local, 'uploads');
let activeDir = local;
export const dataDir = () => activeDir;
export const uploadsDir = () => path.join(activeDir, 'uploads');
export const rand = () => randomBytes(32).toString('hex');
export const derive = (value, salt) =>
  promisify(scrypt)(value, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });

// Human-readable identity of the database in use, for the admin command.
// Never includes the auth token.
export function databaseHost() {
  if (tursoConfigured()) {
    try {
      return new URL(tursoUrl).host;
    } catch {
      return 'Turso (unparseable TURSO_DATABASE_URL)';
    }
  }
  return path.join(activeDir, 'portfolio.sqlite');
}

const schema = [
  'CREATE TABLE IF NOT EXISTS account(id INTEGER PRIMARY KEY,login TEXT,salt TEXT,hash TEXT,first INTEGER)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expires INTEGER,salt TEXT)',
  'CREATE TABLE IF NOT EXISTS content(id INTEGER PRIMARY KEY,body TEXT)',
  'CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY, name TEXT,email TEXT,details TEXT,created TEXT,seen INTEGER DEFAULT 0,delivery TEXT)',
  // url holds the Vercel Blob pathname for uploaded files stored in Blob;
  // NULL means the file lives in the local uploads folder.
  'CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, private INTEGER, url TEXT)',
];

function localFileUrl() {
  // Keep the old behaviour: if the configured data directory is not
  // writable, fall back to a temporary directory instead of crashing.
  const candidates = local === fallbackDir ? [local] : [local, fallbackDir];
  let lastError;
  for (const dir of candidates) {
    try {
      mkdirSync(path.join(dir, 'uploads'), { recursive: true, mode: 0o700 });
      activeDir = dir;
      if (dir !== local)
        console.warn(
          `PORTFOLIO_DATA directory "${local}" is not writable; using temporary directory "${dir}".`,
        );
      return 'file:' + path.join(dir, 'portfolio.sqlite');
    } catch (err) {
      lastError = err;
      if (!['EROFS', 'EACCES', 'EPERM', 'ENOENT'].includes(err?.code)) throw err;
    }
  }
  throw lastError;
}

const pool = (globalThis.fzDatabases ??= new Map());
async function openClient() {
  if (tursoConfigured()) {
    const { createClient } = await import('@libsql/client/web');
    return createClient({ url: tursoUrl, authToken: tursoToken });
  }
  const { createClient } = await import('@libsql/client');
  return createClient({ url: localFileUrl() });
}

async function migrate(client) {
  for (const statement of schema) await client.execute(statement);
  // Databases created before Blob support have no files.url column.
  const columns = await client.execute('PRAGMA table_info(files)');
  if (!columns.rows.some((row) => row.name === 'url'))
    await client.execute('ALTER TABLE files ADD COLUMN url TEXT');
}

// One client (and one schema check) per process, keyed by database target so
// a changed env in tests cannot reuse the wrong connection.
export function database() {
  const key = tursoConfigured() ? tursoUrl : 'file:' + local;
  if (!pool.has(key))
    pool.set(
      key,
      openClient().then(async (client) => {
        await migrate(client);
        return client;
      }),
    );
  return pool.get(key);
}

const plain = (row) => (row ? { ...row } : undefined);
function wrap(executor) {
  return {
    async query(text, args = []) {
      const result = await executor.execute({ sql: text, args });
      return result.rows.map(plain);
    },
    async one(text, args = []) {
      const result = await executor.execute({ sql: text, args });
      return plain(result.rows[0]);
    },
    async run(text, args = []) {
      const result = await executor.execute({ sql: text, args });
      return {
        rowsAffected: result.rowsAffected,
        lastInsertRowid:
          result.lastInsertRowid === undefined ? undefined : Number(result.lastInsertRowid),
      };
    },
  };
}

export async function query(text, args) {
  return wrap(await database()).query(text, args);
}
export async function one(text, args) {
  return wrap(await database()).one(text, args);
}
export async function run(text, args) {
  return wrap(await database()).run(text, args);
}

// Runs fn inside a write transaction; fn receives { query, one, run } bound
// to the transaction. Commits on success, rolls back on any throw.
export async function writeTx(fn) {
  const client = await database();
  const tx = await client.transaction('write');
  try {
    const result = await fn(wrap(tx));
    await tx.commit();
    return result;
  } catch (e) {
    try {
      await tx.rollback();
    } catch {}
    throw e;
  } finally {
    tx.close?.();
  }
}

export const account = () => one('SELECT * FROM account WHERE id=1');
export async function credentials(user, pass, first = 0, prior) {
  const salt = rand(),
    key = await derive(pass, salt);
  await writeTx(async (tx) => {
    if (prior && (await tx.one('SELECT salt FROM account WHERE id=1'))?.salt !== prior)
      throw Error('Login changed.');
    await tx.run('INSERT OR REPLACE INTO account VALUES(1,?,?,?,?)', [
      user,
      salt,
      key.toString('hex'),
      first,
    ]);
    // Changing credentials revokes every existing session.
    await tx.run('DELETE FROM sessions');
  });
}

// Trivial query used by the keep-alive cron so the free Turso database is
// not archived for inactivity.
export async function ping() {
  await one('SELECT 1 AS ok');
}
