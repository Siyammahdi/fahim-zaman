import { checkSocial } from '../../lib/resolve.mjs';
import { discover, downloadPanel } from '../../lib/behance.mjs';
import { Work } from '../../lib/work';
import { timingSafeEqual, createHash } from 'node:crypto';
import { existsSync, statSync, createReadStream, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { handleUpload } from '@vercel/blob/client';
import { get as blobGet, head as blobHead, del as blobDel } from '@vercel/blob';
import {
  account,
  credentials,
  dataDir,
  uploadsDir,
  derive,
  rand,
  query,
  one,
  run,
  writeTx,
  blobConfigured,
} from '../../lib/storage.mjs';
import { loadContent, parseOrigin } from '../../lib/store';
import base from '../../lib/content.json';
import Journal from '../../lib/journal';
import { ensureJournal } from '../../lib/seed';
import { embedURL } from '../../lib/links';

export const config = { api: { bodyParser: false, responseLimit: false } };
const pub = path.join(process.cwd(), 'public');
const quota = (globalThis.fzQuota ??= new Map());
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
function limit(key, max, minutes) {
  const now = Date.now();
  let entry = quota.get(key);
  if (!entry || entry.until < now) {
    entry = { count: 0, until: now + minutes * 60000 };
    quota.set(key, entry);
  }
  if (++entry.count > max) fail(429, 'Too many attempts. Try again later.');
}
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  woff: 'font/woff',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  txt: 'text/plain',
};
const mime = (file) => types[file.split('.').pop()];
async function file(req, res, f) {
  if (!existsSync(f) || !mime(f)) fail(404, 'File not found.');
  const size = statSync(f).size;
  let start = 0,
    end = size - 1;
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    start = Number(range[1]);
    if (range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) fail(416, 'Invalid range.');
    res.statusCode = 206;
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  }
  res.setHeader('Content-Type', mime(f));
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Length', end - start + 1);
  if (req.method === 'HEAD') res.end();
  else await pipeline(createReadStream(f, { start, end }), res);
}
async function body(req, max) {
  let total = 0;
  const chunks = [];
  for await (const chunk of req) {
    total += chunk.length;
    if (total > max) fail(413, 'This file is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const uploadPattern = /^\/api\/uploads\/[a-f0-9]{64}\.(png|webp|jpg|gif|pdf|mp4|webm)$/;
function checkMediaShape(src, kind, refs) {
  if (!src) return;
  const prefix = src.startsWith('/images/') ? '/images/' : '/api/uploads/';
  const file = src.slice(prefix.length);
  if (
    !src.startsWith(prefix) ||
    !/^[a-zA-Z0-9_.-]+$/.test(file) ||
    !(
      kind === 'pdf' ? /\.pdf$/ : kind === 'video' ? /\.(mp4|webm)$/ : /\.(webp|jpg|png|svg|gif)$/
    ).test(file)
  )
    fail(400, 'Invalid local media reference.');
  refs.push(src);
}
async function checkMediaExist(refs) {
  const uploads = [...new Set(refs.filter((src) => src.startsWith('/api/uploads/')))];
  for (const src of refs)
    if (src.startsWith('/images/') && !existsSync(path.join(pub, 'images', src.slice(8))))
      fail(400, 'Missing media. Re-upload the file.');
  if (!uploads.length) return;
  const found = new Set(
    (
      await query(
        'SELECT id FROM files WHERE id IN (' + uploads.map(() => '?').join(',') + ')',
        uploads,
      )
    ).map((row) => row.id),
  );
  if (uploads.some((src) => !found.has(src))) fail(400, 'Missing media. Re-upload the file.');
}
// Magic-byte sniffing shared by the local upload route and the Blob
// registration route. head is the first bytes, tail the last bytes (PDF EOF).
function sniffExt(head, tail) {
  let ext;
  if (
    /^GIF8[79]a$/.test(head.toString('latin1', 0, 6)) &&
    head.length > 13 &&
    head.readUInt16LE(6) * head.readUInt16LE(8) <= 42000000
  )
    ext = 'gif';
  if (head.slice(0, 8).toString('hex') === '89504e470d0a1a0a') ext = 'png';
  if (head.slice(0, 3).toString('hex') === 'ffd8ff') ext = 'jpg';
  if (head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP')
    ext = 'webp';
  if (head.toString('ascii', 0, 5) === '%PDF-' && tail.includes('%%EOF')) ext = 'pdf';
  if (head.toString('ascii', 4, 8) === 'ftyp') ext = 'mp4';
  if (head.subarray(0, 4).toString('hex') === '1a45dfa3') ext = 'webm';
  return ext;
}
const uploadLimit = (ext) => (['mp4', 'webm'].includes(ext) ? 40 : 12) * 1024 * 1024;
async function streamToBuffer(stream, max) {
  const chunks = [];
  let total = 0;
  for await (const chunk of Readable.fromWeb(stream)) {
    total += chunk.length;
    if (total > max) break;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
// Serves an uploaded file stored in the private Vercel Blob store. The
// caller has already applied the same private/session checks as for local
// files, so draft uploads stay admin-only and published ones are public.
async function serveBlob(req, res, pathname, ext) {
  if (req.method === 'HEAD') {
    const meta = await blobHead(pathname).catch(() => null);
    if (!meta) fail(404, 'File not found.');
    res.setHeader('Content-Type', mime('x.' + ext));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', meta.size);
    return res.end();
  }
  const range = req.headers.range;
  const result = await blobGet(pathname, {
    access: 'private',
    headers: range ? { Range: range } : undefined,
  }).catch(() => null);
  if (!result || result.statusCode !== 200 || !result.stream) fail(404, 'File not found.');
  const contentRange = result.headers.get('content-range');
  if (contentRange) {
    res.statusCode = 206;
    res.setHeader('Content-Range', contentRange);
  }
  res.setHeader('Content-Type', mime('x.' + ext));
  res.setHeader('Accept-Ranges', 'bytes');
  const length = result.headers.get('content-length');
  if (length) res.setHeader('Content-Length', length);
  await pipeline(Readable.fromWeb(result.stream), res);
}
async function validate(x) {
  if (
    !x ||
    typeof x !== 'object' ||
    !Array.isArray(x.copy) ||
    x.copy.length !== base.copy.length ||
    !Array.isArray(x.categories) ||
    !Array.isArray(x.jobs) ||
    !Array.isArray(x.albums) ||
    x.albums.length !== 4 ||
    !Array.isArray(x.awards) ||
    x.awards.length !== 3 ||
    !x.roles?.length ||
    !x.resume ||
    !x.theme ||
    !x.social ||
    !x.art
  )
    fail(400, 'Incomplete portfolio.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email)) fail(400, 'Check the public email address.');
  const mediaRefs = [];
  function walk(obj, depth = 0) {
    if (depth > 10) fail(400, 'Invalid content.');
    if (typeof obj === 'string' && obj.length > 40000) fail(400, 'One field is too long.');
    if (obj && typeof obj === 'object') {
      for (const [key, value] of Object.entries(obj)) {
        if (['__proto__', 'prototype', 'constructor'].includes(key)) fail(400, 'Invalid field.');
        if (key === 'video') checkMediaShape(value, 'video', mediaRefs);
        if (key === 'src') checkMediaShape(value, undefined, mediaRefs);
        if (key === 'pdf') checkMediaShape(value, 'pdf', mediaRefs);
        if ((key === 'url' || obj === x.social) && value && !/^https:\/\/[^\s]+$/.test(value))
          fail(400, 'Use a complete https:// link.');
        walk(value, depth + 1);
      }
    }
  }
  if (
    !Array.isArray(x.expertise) ||
    x.expertise.some(
      (t) =>
        !t ||
        typeof t.title !== 'string' ||
        !t.title.trim() ||
        typeof t.points !== 'string' ||
        typeof t.icon?.src !== 'string',
    )
  )
    fail(400, 'Check the expertise cards.');
  walk(x);
  await checkMediaExist(mediaRefs);
  Work.prepare(x);
  for (const category of x.categories) {
    if (!category.title?.trim() || !Array.isArray(category.projects))
      fail(400, 'Give each category a name.');
    for (const p of category.projects)
      if (!p.title?.trim() || !(p.url || p.images?.length || p.film || p.video))
        fail(400, 'Each project needs a title and media or a link.');
  }
  if (
    !x.copy.every((item) => typeof item?.text === 'string') ||
    !Array.isArray(x.roles) ||
    !x.roles.every((r) => typeof r === 'string') ||
    !x.albums.every((album) => Array.isArray(album?.images)) ||
    !x.jobs.every((job) => typeof job?.duties === 'string') ||
    !x.art['FM logo']?.src ||
    !x.art['Work portrait']?.src ||
    !['original', 'editor', 'upload'].includes(x.resume.mode)
  )
    fail(400, 'Incomplete page data.');
  if (
    !x.vlog?.heading?.trim() ||
    !x.vlog.author?.trim() ||
    !x.vlog.topics?.length ||
    !x.vlog.style ||
    !Array.isArray(x.vlog.posts)
  )
    fail(400, 'Incomplete vlog settings.');
  const seen = new Set();
  for (const p of x.vlog.posts) {
    if (!['title', 'summary', 'body', 'date', 'slug', 'author'].every((k) => typeof p[k] === 'string'))
      fail(400, 'Incomplete post.');
    if (
      !p.slug ||
      Journal.tidy(p.slug) !== p.slug ||
      seen.has(p.slug) ||
      !['Draft', 'Published'].includes(p.status) ||
      !p.cover ||
      !Array.isArray(p.images)
    )
      fail(400, 'Check the post URLs and fields.');
    seen.add(p.slug);
    if (p.status === 'Draft') continue;
    if (
      !p.title.trim() ||
      !x.vlog.topics.includes(p.topic) ||
      !p.date ||
      !['Article', 'Photos', 'Video'].includes(p.format) ||
      (p.format === 'Video' && !p.video && !embedURL(p.url)) ||
      (p.format === 'Photos' && !p.cover.src) ||
      (p.format === 'Article' && !p.body.trim())
    )
      fail(400, 'Complete the published posts.');
  }
  if (x.resume.mode === 'upload' && !x.resume.pdf) fail(400, 'Choose a PDF first.');
}

const resendKey = process.env.RESEND_API_KEY?.trim() || '';
const meetingFrom = process.env.MEETING_FROM?.trim() || '';
const meetingEmail = process.env.MEETING_EMAIL?.trim() || '';
const notifyTo = (resendKey && meetingFrom && meetingEmail) || '';
async function notify(id, name, email, details) {
  if (!notifyTo) return;
  let status = 'Failed';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(9000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + resendKey,
      },
      body: JSON.stringify({
        from: meetingFrom,
        to: [notifyTo],
        reply_to: email,
        subject: 'Portfolio meeting request',
        text: [name, email, details].join('\n'),
      }),
    });
    if (res.ok && (await res.json()).id) status = 'Accepted';
  } catch {}
  await run('UPDATE mail SET delivery=? WHERE id=?', [status, id]);
}
const digest = (t) => createHash('sha256').update(t).digest('hex');
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const json = (value) => res.json(value);
  try {
    const a = await account();
    const route = '/api/' + (Array.isArray(req.query.route) ? req.query.route.join('/') : '');
    const token = digest(req.cookies?.fzstudio || '');
    const auth = !!(
      a &&
      (await one('SELECT token FROM sessions WHERE token=? AND salt=? AND expires>?', [
        token,
        a.salt,
        Date.now(),
      ]))
    );
    const ready = auth && !a.first;
    const host = req.headers.host || '';
    const url = parseOrigin(process.env.PORTFOLIO_URL);
    const secure =
      url?.protocol === 'https:' ||
      !!req.socket?.encrypted ||
      ((process.env.VERCEL === '1' || process.env.TRUST_PROXY === '1') &&
        req.headers['x-forwarded-proto'] === 'https');
    const cookie = (value, life) =>
      'fzstudio=' +
      value +
      '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
      life +
      (secure ? '; Secure' : '');
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (route === '/api/site') return json(await loadContent());
      if (route === '/api/session')
        return json({
          ...(auth ? { user: a.login, first: !!a.first } : { setup: !a }),
          blob: blobConfigured(),
        });
      if (uploadPattern.test(route)) {
        const entry = await one('SELECT private, url FROM files WHERE id=?', [route]);
        if (!entry || (entry.private && !ready)) fail(404, 'Not found.');
        res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'");
        if (entry.url) {
          if (!blobConfigured()) fail(404, 'Not found.');
          return await serveBlob(req, res, entry.url, route.split('.').pop());
        }
        return await file(req, res, path.join(uploadsDir(), path.basename(route)));
      }
      if (!ready) fail(401, 'Sign in again.');
      if (route === '/api/studio') return json(await loadContent(true));
      if (route === '/api/inbox')
        return json({
          destination: notifyTo,
          messages: await query('SELECT * FROM mail ORDER BY id DESC'),
        });
      fail(404, 'Unknown route.');
    }
    const expected = url?.origin || (secure ? 'https://' : 'http://') + host;
    if (req.method !== 'POST' || req.headers.origin !== expected || req.headers['x-studio'] !== '1')
      fail(403, 'Open the form on the portfolio domain.');
    const ip =
      (process.env.TRUST_PROXY === '1' ? req.headers['x-real-ip'] : null) || req.socket.remoteAddress;
    if (quota.size > 250) for (const [key, v] of quota) if (v.until < Date.now()) quota.delete(key);
    if (route === '/api/upload-token' || route === '/api/upload-complete') {
      // Direct-to-Blob uploads: file bytes never pass through this function
      // (Vercel rejects request bodies over 4.5 MB). The browser first gets
      // a scoped client token here, uploads straight to the private Blob
      // store, then registers the finished upload for verification.
      if (!ready) fail(401, 'Sign in with your updated account.');
      if (!blobConfigured()) fail(400, 'Blob storage is not configured.');
      let payload;
      try {
        payload = JSON.parse(await body(req, 24000));
      } catch {
        fail(400, 'Invalid request.');
      }
      if (route === '/api/upload-token') {
        try {
          const result = await handleUpload({
            request: req,
            body: payload,
            onBeforeGenerateToken: async (pathname) => {
              const match = /^uploads\/[a-f0-9]{64}\.(png|webp|jpg|gif|pdf|mp4|webm)$/.exec(
                pathname,
              );
              if (!match) throw Error('Invalid upload name.');
              const ext = match[1];
              return {
                allowedContentTypes: [mime('x.' + ext)],
                maximumSizeInBytes: uploadLimit(ext),
                addRandomSuffix: false,
                allowOverwrite: true,
              };
            },
          });
          return json(result);
        } catch (e) {
          fail(400, e.message || 'Could not start the upload.');
        }
      }
      const pathname = String(payload?.pathname || '');
      const match = /^uploads\/([a-f0-9]{64})\.(png|webp|jpg|gif|pdf|mp4|webm)$/.exec(pathname);
      if (!match) fail(400, 'Invalid upload name.');
      const ext = match[2];
      const meta = await blobHead(pathname).catch(() => null);
      if (!meta) fail(400, 'Upload not found. Try again.');
      const reject = async (message) => {
        await blobDel(pathname).catch(() => {});
        fail(400, message);
      };
      if (meta.size > uploadLimit(ext))
        await reject(
          ['mp4', 'webm'].includes(ext)
            ? 'Maximum file size is 40 MB.'
            : 'Maximum file size is 12 MB.',
        );
      const headResult = await blobGet(pathname, {
        access: 'private',
        headers: { Range: 'bytes=0-8191' },
      }).catch(() => null);
      if (!headResult?.stream) fail(400, 'Upload not found. Try again.');
      const head = await streamToBuffer(headResult.stream, 8192);
      let tail = head;
      if (ext === 'pdf') {
        const tailResult = await blobGet(pathname, {
          access: 'private',
          headers: { Range: 'bytes=' + Math.max(0, meta.size - 4096) + '-' },
        }).catch(() => null);
        if (tailResult?.stream) tail = await streamToBuffer(tailResult.stream, 4096);
      }
      if (sniffExt(head, tail) !== ext) await reject('Unsupported upload.');
      const src = '/api/' + pathname;
      // Re-uploading the same file keeps its current private/public state,
      // matching the local upload route.
      await run(
        'INSERT INTO files(id,private,url) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET url=excluded.url',
        [src, pathname],
      );
      return json({ src });
    }
    if (route === '/api/upload') {
      if (!ready) fail(401, 'Sign in with your updated account.');
      if (blobConfigured())
        fail(400, 'Uploads go directly to Blob storage in this deployment.');
      const buf = await body(req, 40 * 1024 * 1024);
      const ext = sniffExt(buf, buf.slice(-4096));
      if (!ext) fail(400, 'Unsupported upload.');
      if (buf.length > uploadLimit(ext))
        fail(
          413,
          ['mp4', 'webm'].includes(ext)
            ? 'Maximum file size is 40 MB.'
            : 'Maximum file size is 12 MB.',
        );
      const src = '/api/uploads/' + createHash('sha256').update(buf).digest('hex') + '.' + ext;
      writeFileSync(path.join(dataDir(), src.slice(5)), buf, { mode: 0o600 });
      await run('INSERT OR IGNORE INTO files(id,private) VALUES(?,1)', [src]);
      return json({ src });
    }
    if (req.headers['content-type'] !== 'application/json') fail(400, 'JSON expected.');
    let data;
    const input = await body(req, ready ? 3000000 : 24000);
    try {
      data = JSON.parse(input);
    } catch {
      fail(400, 'Invalid request.');
    }
    if (!data || typeof data !== 'object') fail(400, 'Invalid input.');
    if (route === '/api/meeting') {
      limit('meeting' + ip, 10, 10);
      const { name, email, details, website } = data;
      if (
        website ||
        ![name, email, details].every((x) => typeof x === 'string' && x.trim()) ||
        name.length > 140 ||
        email.length > 254 ||
        details.length > 3500 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      )
        fail(400, 'Check your name, email and message.');
      const { lastInsertRowid: id } = await run(
        'INSERT INTO mail (name,email,details,created,delivery) VALUES (?,?,?,?,?)',
        [name, email, details, new Date().toISOString(), notifyTo ? 'Sending' : 'Inbox only'],
      );
      await notify(id, name, email, details);
      return json({ received: true });
    }
    if (route === '/api/login') {
      limit('signin' + ip, 12, 5);
      if (!a) fail(403, 'Create the account using npm run admin.');
      const key = await derive(String(data.password || ''), a.salt);
      if (
        !timingSafeEqual(key, Buffer.from(a.hash, 'hex')) ||
        data.user !== a.login ||
        a.salt !== (await account())?.salt
      )
        fail(401, 'Incorrect login ID or password.');
      const sid = rand();
      await run('DELETE FROM sessions WHERE expires<=?', [Date.now()]);
      await run('INSERT INTO sessions VALUES(?,?,?)', [digest(sid), Date.now() + 28800000, a.salt]);
      quota.delete('signin' + ip);
      res.setHeader('Set-Cookie', cookie(sid, 28800));
      return json({ user: a.login, first: !!a.first });
    }
    if (route === '/api/logout') {
      await run('DELETE FROM sessions WHERE token=?', [token]);
      res.setHeader('Set-Cookie', cookie('', 0));
      return json({ ok: true });
    }
    if (!auth) fail(401, 'Sign in again.');
    if (route === '/api/account') {
      limit('change', 10, 5);
      if (
        !/^[a-zA-Z0-9_.-]{3,48}$/.test(data.user) ||
        typeof data.newPassword !== 'string' ||
        data.newPassword.length < 12 ||
        data.newPassword.length > 180
      )
        fail(400, 'Use a valid ID and at least 12 characters for the password.');
      const key = await derive(String(data.password || ''), a.salt);
      if (!timingSafeEqual(key, Buffer.from(a.hash, 'hex')) || a.salt !== (await account())?.salt)
        fail(403, 'Check your current password.');
      await credentials(data.user, data.newPassword, 0, a.salt);
      res.setHeader('Set-Cookie', cookie('', 0));
      return json({ ok: true });
    }
    if (!ready) fail(403, 'Change the starter password first.');
    if (route === '/api/social') {
      limit('social' + ip, 45, 5);
      if (typeof data.url !== 'string' || data.url.length > 3000) fail(400, 'Enter a public link.');
      return json(await checkSocial(data.url));
    }
    if (route === '/api/behance') {
      limit('behance' + ip, 160, 5);
      try {
        if (data.panel) {
          const blob = await downloadPanel(data.url, data.panel);
          res.setHeader('Content-Type', blob.type);
          res.setHeader('Content-Security-Policy', "default-src 'none'");
          return res.end(Buffer.from(await blob.arrayBuffer()));
        }
        return json({ links: await discover(data.url) });
      } catch {
        fail(422, 'Behance did not provide public panels. Upload your project files instead.');
      }
    }
    if (route === '/api/read') {
      await run('UPDATE mail SET seen=? WHERE id=?', [+!!data.seen, data.id]);
      return json({ ok: true });
    }
    if (route === '/api/publish') {
      await validate(data.site);
      const body = JSON.stringify(data.site);
      const version = await writeTx(async (tx) => {
        const current = await tx.one('SELECT id FROM content ORDER BY id DESC LIMIT 1');
        if (data.version !== (current?.id || 0))
          fail(409, 'Another tab has saved changes. Reload before trying again.');
        const { lastInsertRowid: version } = await tx.run('INSERT INTO content (body) VALUES (?)', [
          body,
        ]);
        // Uploads start private; only files referenced by the published
        // content become public. Everything else stays admin-only.
        await tx.run('UPDATE files SET private=1');
        // Only media referenced by the public view becomes public, so
        // draft-post media stays private (mirrors loadContent()).
        const publicSite = structuredClone(data.site);
        ensureJournal(publicSite);
        Work.prepare(publicSite);
        publicSite.vlog.posts = publicSite.vlog.posts.filter(
          (post) => post.status === 'Published',
        );
        if (publicSite.resume.mode !== 'upload') publicSite.resume.pdf = '';
        const open = new Set();
        (function expose(node) {
          if (node && typeof node === 'object')
            for (const [k, v] of Object.entries(node)) {
              if (
                ['src', 'pdf', 'video'].includes(k) &&
                typeof v === 'string' &&
                v.startsWith('/api/uploads/')
              )
                open.add(v);
              else expose(v);
            }
        })(publicSite);
        for (const src of open) await tx.run('UPDATE files SET private=0 WHERE id=?', [src]);
        await tx.run('DELETE FROM content WHERE id < ?', [version - 20]);
        return version;
      });
      return json({ version });
    }
    fail(404, 'Unknown operation.');
  } catch (e) {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    if (!e.status) console.error('API error:', e);
    res.statusCode = e.status || 500;
    return res.json({ error: e.status ? e.message : 'Could not complete the request.' });
  }
}
