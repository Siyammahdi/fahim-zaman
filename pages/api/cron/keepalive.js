import { ping } from '../../../lib/storage.mjs';

// Daily Vercel Cron target (see vercel.json). Runs one trivial query so the
// free Turso database is not archived for inactivity. Vercel sends
// Authorization: Bearer $CRON_SECRET when CRON_SECRET is set.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const secret = process.env.CRON_SECRET?.trim();
  if (secret && req.headers.authorization !== 'Bearer ' + secret)
    return res.status(401).json({ error: 'Unauthorized.' });
  await ping();
  return res.json({ ok: true });
}
