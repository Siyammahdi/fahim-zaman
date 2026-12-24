import { loadContent, origin } from '../lib/store';
import { Work } from '../lib/work';
import Journal from '../lib/journal';
export async function getServerSideProps({ res }) {
  const { site } = await loadContent();
  const paths = [
    '/',
    '/vlog',
    ...site.vlog.posts.map((p) => Journal.href(p)),
    ...site.categories.flatMap((c) => [Work.url(c), ...c.projects.map((p) => Work.url(c, p))]),
  ];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.end(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map((path) => '<url><loc>' + Journal.esc(origin() + path) + '</loc></url>').join('') +
      '</urlset>',
  );
  return { props: {} };
}
export default function Sitemap() {
  return null;
}
