import { Work } from './work';
import content from './content.json';
import { ensureJournal } from './seed';
import { sql } from './storage.mjs';

export function loadContent(privateView = false) {
  const row = sql('SELECT * FROM content ORDER BY id DESC LIMIT 1').get();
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
export const origin = () =>
  new URL(process.env.PORTFOLIO_URL || 'http://localhost:' + (process.env.PORT || 3000)).origin;
