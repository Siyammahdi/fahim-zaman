'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
function tag(name, cls = '', text = '') {
  const node = document.createElement(name);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
function add(parent, ...items) {
  parent.append(...items);
  return parent;
}
function button(text, handler, cls = '') {
  const el = tag('button', cls, text);
  el.type = 'button';
  el.onclick = handler;
  return el;
}
function picture(item, cls = '') {
  const el = tag('img', cls);
  el.src = item.src;
  el.alt = item.alt || '';
  return el;
}
function ink(el, color) {
  if (/^#[\da-f]{6}$/i.test(color)) el.style.color = color;
  return el;
}
function cv(v) {
  const el = tag('article', 'cv');
  const main = tag('div'),
    side = tag('div');
  add(
    el,
    tag('h1', '', v.title),
    tag('h3', '', v.position),
    tag('div', 'metadata', [v.location, v.email].filter(Boolean).join('  •  ')),
    tag('p', '', v.intro),
  );
  add(main, tag('h2', '', 'Experience'));
  for (const job of v.experience.split(/\n\s*\n/)) {
    const [title, ...list] = job.split('\n');
    add(main, add(tag('section'), tag('h3', '', title), ...list.map((t) => tag('p', '', t))));
  }
  for (const [k, title] of Object.entries({
    skills: 'Expertise',
    tools: 'Tools',
    awards: 'Recognition',
    education: 'Education',
    languages: 'Languages',
  })) {
    if (v[k]) add(side, add(tag('section'), tag('h2', '', title), tag('p', '', v[k])));
  }
  add(el, add(tag('div', 'cv-columns'), main, side));
  return el;
}
async function request(route, data) {
  const binary = data instanceof Blob;
  const resp = await fetch('/api/' + route, {
    method: data ? 'POST' : 'GET',
    cache: 'no-store',
    headers: {
      'X-Studio': '1',
      'Content-Type': binary ? 'application/octet-stream' : 'application/json',
    },
    body: binary ? data : JSON.stringify(data),
  });
  const result = await resp.json();
  if (!resp.ok) throw Error(result.error || 'Please try again.');
  return result;
}
let blobUploads;
async function uploadToBlob(file) {
  // On Vercel the file goes straight from the browser to the private Blob
  // store; only a scoped token request and the registration call touch the
  // API. The name stays the content hash, as with local uploads.
  const ext = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'application/pdf': 'pdf',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
  }[file.type];
  if (!ext) throw Error('Unsupported file type.');
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const pathname = 'uploads/' + hash + '.' + ext;
  const { upload } = await import('@vercel/blob/client');
  await upload(pathname, file, {
    access: 'private',
    handleUploadUrl: '/api/upload-token',
    headers: { 'X-Studio': '1' },
    contentType: file.type,
    multipart: file.size > 8 * 1024 * 1024,
  });
  return request('upload-complete', { pathname });
}
async function api(route, data) {
  if (route === 'upload' && data instanceof Blob) {
    if (blobUploads === undefined) blobUploads = !!(await request('session')).blob;
    if (blobUploads) return uploadToBlob(data);
  }
  return request(route, data);
}

export { $, $$, tag, add, button, picture, ink, cv, api };
export function draft() {
  try {
    return JSON.parse(sessionStorage.getItem('draft') || 'null');
  } catch {
    return null;
  }
}
export function openDraft(site, url) {
  const tab = window.open('about:blank', '_blank');
  if (!tab) throw Error('Allow pop-ups to preview your changes.');
  try {
    tab.sessionStorage.setItem('draft', JSON.stringify(site));
    tab.opener = null;
    tab.location.replace(new URL(url, location.origin).href);
  } catch {
    tab.close();
    throw Error('Could not open a preview. Enable browser storage.');
  }
}
