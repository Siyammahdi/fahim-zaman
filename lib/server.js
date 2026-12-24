import { loadContent, origin } from './store';
export async function pageProps(view, { params, query, res }) {
  const site = view === 'studio' ? null : (await loadContent()).site;
  const slug = params?.slug || '';
  if (slug && !site.vlog.posts.some((p) => p.slug === slug)) return { notFound: true };
  const [cat = '', project = '', ...extra] = params?.path || [];
  if (view === 'work') {
    const c = site.categories.find((c) => c.key === cat);
    if (
      extra.length ||
      (!('draft' in query) && (!c || (project && !c.projects.some((p) => p.key === project))))
    )
      return { notFound: true };
  }
  const noIndex = view === 'studio' || 'draft' in query || 'edit' in query;
  res.setHeader('Cache-Control', 'private, no-store');
  return { props: { site, view, slug, cat, project, noIndex, base: origin() } };
}
