// Read public project images only. Never send cookies or turn arbitrary URLs into requests.
export function galleryLink(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== 'https:' ||
    !['behance.net', 'www.behance.net', 'm.behance.net'].includes(parsed.host) ||
    parsed.username ||
    parsed.password
  )
    return null;
  const match = parsed.pathname.match(/^\/(?:gallery|embed\/project)\/(\d{1,16})(?:\/([^/]+))?/);
  if (!match) return null;
  const slug =
    match[2] && /^[a-zA-Z0-9_%.-]+$/.test(match[2]) && !/^\.+$/.test(match[2]) ? '/' + match[2] : '';
  return { id: match[1], url: 'https://www.behance.net/gallery/' + match[1] + slug };
}
const asset =
  /^https:\/\/mir-s3-cdn-cf\.behance\.net\/project_modules\/([a-z\d_-]+)\/([a-z\d_-]+)\.([\w.-]+)\.(png|jpe?g|webp|gif)$/i;
function validateAsset(value, id) {
  const parts = typeof value === 'string' && value.length < 512 && value.match(asset);
  return parts && parts[2].endsWith(id) && !parts[3].includes('..') ? parts : null;
}
export function extractPanels(html, id) {
  const body = html.replace(/\\u002[fF]|\\\//g, '/').replace(/&#x2[fF];/g, '/');
  const results = new Map();
  // Each panel can occur repeatedly in a responsive srcset. Preserve first position.
  for (const [url] of body.matchAll(
    /https:\/\/mir-s3-cdn-cf\.behance\.net\/project_modules\/[\w-]+\/[\w.-]+\.(?:png|jpe?g|webp|gif)\b/gi,
  )) {
    const m = validateAsset(url, id);
    if (!m) continue;
    const key = m[2] + '.' + m[3],
      size = Number(m[1].match(/\d+/)?.[0] || 0);
    const score = m[4].toLowerCase() === 'gif' ? 9999 : size >= 1400 ? 4000 - size : size || 1;
    if (!results.has(key) || results.get(key).score < score) results.set(key, { url, score });
    if (results.size > 100) throw Error('Import up to 100 panels at a time.');
  }
  return [...results.values()].map((i) => i.url);
}
async function bytes(url, max, expected, projectId = '') {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(16000),
    redirect: projectId ? 'manual' : 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (projectId && [301,302,307,308].includes(response.status)) {
    const location=response.headers.get('location');
    const canonical=location && galleryLink(new URL(location,url).href);
    if(canonical && canonical.id===projectId && canonical.url!==url)
      return bytes(canonical.url,max,expected);
  }
  if (!response.ok || !response.body || !expected.test(response.headers.get('content-type') || ''))
    throw Error('The project is not available for automatic import.');
  let total = 0;
  const parts = [];
  for await (const chunk of response.body) {
    total += chunk.length;
    if (total > max) throw Error('The file is too large to import.');
    parts.push(chunk);
  }
  return new Blob(parts, { type: response.headers.get('content-type').split(';')[0] });
}
export async function discover(value) {
  const project = galleryLink(value);
  if (!project) throw Error('Use the public gallery link.');
  const html = await (await bytes(project.url, 8 * 1024 * 1024, /^text\/html/i, project.id)).text();
  if (/<title[^>]*>\s*Client Challenge/i.test(html)) throw Error('Behance requires verification.');
  const links = extractPanels(html, project.id);
  if (!links.length) throw Error('No public artwork found.');
  return links;
}
export async function downloadPanel(value, url) {
  const project = galleryLink(value);
  if (!project || !validateAsset(url, project.id)) throw Error('Invalid project image.');
  return bytes(url, 12 * 1024 * 1024, /^image\/(png|jpeg|webp|gif)(;|$)/i);
}
