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
async function api(route, data) {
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
