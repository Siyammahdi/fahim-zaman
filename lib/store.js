import { Work } from './work';
import content from './content.json';
import { ensureJournal } from './seed';
import { one } from './storage.mjs';

export async function loadContent(privateView = false) {
  let row = null;
  try {
    row = await one('SELECT * FROM content ORDER BY id DESC LIMIT 1');
  } catch (err) {
    if (privateView) throw err;
    console.warn('Database unavailable, serving bundled portfolio content:', err?.message || err);
  }
  const site = row ? JSON.parse(row.body) : structuredClone(content);
  // Keep edited labels and colors paired with their links in older portfolios.
  if (Object.hasOwn(site.social, 'YouTube')) {
    const [instagram, whatsapp, behance] = site.copy.slice(94, 97);
    site.copy.splice(94, 4, { section: 'Footer', text: 'Mail', kind: 'Text' }, whatsapp, instagram, behance);
    const { WhatsApp, Instagram, Behance } = site.social;
    site.social = { WhatsApp, Instagram, Behance };
  }
  ensureJournal(site);
  Work.prepare(site);
  if (!privateView) {
    site.vlog.posts = site.vlog.posts.filter((post) => post.status === 'Published');
    if (!site.vlog.posts.some((post) => post.id === site.vlog.featured)) site.vlog.featured = '';
    if (site.resume.mode !== 'upload') site.resume.pdf = '';
  }
  return { version: row?.id || 0, site };
}
export function parseOrigin(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  try {
    return new URL(raw);
  } catch {
    try {
      const scheme = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(raw) ? 'http://' : 'https://';
      return new URL(scheme + raw);
    } catch {
      return null;
    }
  }
}
export const origin = () => {
  const explicit = parseOrigin(process.env.PORTFOLIO_URL);
  if (explicit) return explicit.origin;
  const vercelUrl = parseOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL);
  if (vercelUrl) return vercelUrl.origin;
  const port = process.env.PORT || 3000;
  return new URL(`http://localhost:${port}`).origin;
};
