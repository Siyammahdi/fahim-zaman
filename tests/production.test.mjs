import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { once } from 'node:events';
import { createServer } from 'node:net';

test(
  'Production portfolio, publishing, uploads, drafts and booking inbox',
  { timeout: 90000 },
  async (t) => {
    assert(existsSync('.next/BUILD_ID'), 'Build the project before testing.');
    const d = mkdtempSync(join(tmpdir(), 'fz-qa-'));
    const socket = createServer().listen(0, '127.0.0.1');
    await once(socket, 'listening');
    const port = socket.address().port;
    await new Promise((resolve) => socket.close(resolve));
    const origin = 'http://127.0.0.1:' + port;
    const env = {
      ...process.env,
      PORT: String(port),
      PORTFOLIO_DATA: d,
      PORTFOLIO_URL: origin,
      // Force the local file database and local uploads, even if the
      // developer's .env.local points at production Turso/Blob.
      TURSO_DATABASE_URL: '',
      TURSO_AUTH_TOKEN: '',
      BLOB_READ_WRITE_TOKEN: '',
      CRON_SECRET: '',
      MEETING_EMAIL: '',
      RESEND_API_KEY: '',
      MEETING_FROM: '',
      NEXT_TELEMETRY_DISABLED: '1',
    };
    const temp = execFileSync(process.execPath, ['scripts/admin.mjs'], { env, encoding: 'utf8' }).match(
      /password is (\w+)/,
    )[1];
    const child = spawn(
      process.execPath,
      ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
      { env, stdio: ['ignore', 'ignore', 'inherit'] },
    );
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const end = once(child, 'exit');
        child.kill();
        await end;
      }
      rmSync(d, { recursive: true, force: true });
    });
    for (let i = 0; i < 160; i++) {
      try {
        if ((await fetch(origin + '/api/session')).ok) break;
      } catch {}
      await wait(100);
    }
    let cookie = '';
    async function api(route, data, status = 200, guest = false) {
      const binary = Buffer.isBuffer(data);
      const res = await fetch(origin + '/api/' + route, {
        method: data ? 'POST' : 'GET',
        headers: {
          origin,
          'X-Studio': '1',
          cookie: guest ? '' : cookie,
          'Content-Type': binary ? 'application/octet-stream' : 'application/json',
        },
        body: !data ? undefined : binary ? data : JSON.stringify(data),
      });
      const json = await res.json();
      assert.equal(res.status, status, route + ' ' + (json.error || ''));
      if (res.headers.get('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
      return json;
    }
    const page = async (path, status = 200) => {
      const r = await fetch(origin + path);
      assert.equal(r.status, status, path);
      return r.text();
    };
    const home = await page('/');
    assert.match(home, /Fahim Zaman/);
    for (const markup of [home, await page('/vlog'), await page('/work/branding')]) {
      assert(!markup.includes('youtube.svg'));
      const icons = [...markup.matchAll(/aria-label="(Mail|WhatsApp|Instagram|Behance|YouTube)"/g)].map(m=>m[1]);
      assert(icons.length >= 4);
      for (let i=0; i<icons.length; i+=4) assert.deepEqual(icons.slice(i,i+4), ['Mail','WhatsApp','Instagram','Behance']);
    }
    const feed = await page('/vlog');
    assert.match(feed, /application\/ld\+json/);
    assert.match(await page('/admin'), /noindex/);
    assert.match(await page('/robots.txt'), /sitemap.xml/);
    await api('inbox', null, 401);
    await api('login', { user: 'fahim', password: temp });
    await api('studio', null, 401);
    const password = randomBytes(18).toString('hex');
    await api('account', { user: 'tester', password: temp, newPassword: password });
    await api('login', { user: 'tester', password });
    const state = await api('studio'),
      site = state.site;
    assert.equal(site.albums.length, 4);
    assert.equal(site.categories.length, 4);
    assert.equal(site.expertise.length, 3);
    assert(!home.includes('AI-Assisted Web Design'));
    for (const c of site.categories) {
      const path = '/work/' + encodeURIComponent(c.key);
      assert(home.includes('href="' + path + '"'));
      const index = await page(path);
      for (const p of c.projects) {
        const route = path + '/' + encodeURIComponent(p.key);
        assert(index.includes('href="' + route + '"'));
        const viewer = await page(route);
        for (const image of p.images) assert(viewer.includes(image.src));
        if (p.film) assert(viewer.includes('/images/selection.mp4'));
      }
    }
    const fullProject=await page('/work/branding/nateshor-agro-ltd');
    assert.equal((fullProject.match(/class="wk-shot"/g)||[]).length,13);
    assert(fullProject.includes('nateshor-agro-13.webp'));
    assert(!fullProject.includes('<iframe'));
    await page('/work/unknown-collection', 404);
    assert((await page('/sitemap.xml')).includes('/work/graphic-design/'));
    site.expertise.push({
      title: 'Photography',
      points: 'Portraits\nLighting',
      icon: { src: '', alt: '' },
    });
    site.categories[1].projects.push({
      title: 'Embed test',
      images: [],
      url: 'https://www.behance.net/gallery/12345678/Example',
    });

    for (const p of site.vlog.posts) {
      const html = await page('/vlog/' + encodeURIComponent(p.slug));
      assert.match(html, /BlogPosting/);
      assert.match(html, /rel="canonical"/);
    }
    t.diagnostic('Home, admin, robots and all starter articles verified.');
    const upload = async (name) => api('upload', readFileSync('public/images/' + name));
    const picture = await upload('17.webp'),
      pdf = await upload('Fahim-Zaman-Resume.pdf'),
      movie = await upload('selection.mp4');
    assert.equal((await fetch(origin + picture.src)).status, 404);
    site.copy[11].text = 'A new bio <safe>';
    site.art['FM logo'] = picture;
    site.resume.mode = 'upload';
    site.resume.pdf = pdf.src;
    site.categories.push({
      title: 'Film',
      cover: picture,
      projects: [{ title: 'New Reel', video: movie.src, images: [] }],
    });
    site.jobs.push({ ...site.jobs[0], current: false, end: '2026' });
    site.albums[0].images.push(picture);
    const post = {
      ...site.vlog.posts[1],
      title: 'Testing a new post',
      slug: 'test-post',
      id: 'test-id',
      status: 'Draft',
    };
    site.vlog.posts.push(post);
    await api('publish', state);
    await api('publish', state, 409);
    assert(!(await page('/vlog')).includes(post.title));
    await page('/vlog/test-post', 404);
    assert(!(await page('/sitemap.xml')).includes(post.slug));
    assert.match(await page('/'), /A new bio &lt;safe&gt;/);
    const embedded = await page('/work/graphic-design/embed-test');
    assert(embedded.includes('https://www.behance.net/embed/project/12345678'));
    assert(embedded.includes('sandbox="allow-scripts allow-same-origin allow-presentation"'));
    assert((await page('/')).includes('Portraits'));
    site.expertise.pop();
    state.version = (await api('studio')).version;
    post.status = 'Published';
    await api('publish', state);
    assert.match(await page('/sitemap.xml'), /test-post/);
    assert.match(await page('/vlog/test-post'), /Testing a new post/);
    assert.equal((await fetch(origin + picture.src)).status, 200);
    assert.equal((await fetch(origin + pdf.src)).headers.get('content-type'), 'application/pdf');
    const part = await fetch(origin + movie.src, { headers: { Range: 'bytes=0-31' } });
    assert.equal(part.status, 206);
    assert.equal((await part.arrayBuffer()).byteLength, 32);
    t.diagnostic(
      'Upload privacy, video range, edits, conflicts, draft exclusion and publishing verified.',
    );
    await api('meeting', { email: 'a' }, 400, true);
    await api(
      'meeting',
      { name: 'Local QA', email: 'qa@example.com', details: 'Test meeting' },
      200,
      true,
    );
    const [mail] = (await api('inbox')).messages;
    assert.equal(mail.delivery, 'Inbox only');
    assert.equal(mail.name, 'Local QA');
    await api('read', { id: mail.id, seen: true });
    assert.equal((await api('inbox')).messages[0].seen, 1);
    await api('logout', {});
    await api('inbox', null, 401);
    t.diagnostic('Meeting, read status, login and logout verified. No email sent.');
  },
);
