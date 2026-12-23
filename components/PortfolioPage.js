import { Work } from '../lib/work';
import Head from 'next/head';
import { useEffect, useRef } from 'react';
import { portfolio, studio } from '../lib/templates';
import Journal from '../lib/journal';
import { safeLink } from '../lib/links';

const clients = {
  work: () => import('../client/work'),
  home: () => import('../client/portfolio'),
  studio: () => import('../client/studio'),
  vlog: () => import('../client/vlog'),
};
const { esc } = Journal;
function renderShell(site, view, post, cat, project) {
  if (view === 'studio') return studio;
  let shell = portfolio;
  if (view === 'vlog' || view === 'work') {
    const v = site.vlog;
    const nav = portfolio.match(/<header>[\s\S]*?<\/header>/)[0];
    const foot = portfolio.match(/<footer[\s\S]*?<\/footer>/)[0];
    const links = (html) =>
      html
        .replaceAll('href="#', 'href="/#')
        .replace(' aria-current="page"', '')
        .replace('href="/vlog"', 'href="/vlog" aria-current="page"')
        .replace('href="/#work" class="backtop"', 'href="#top" class="backtop"');
    if (view === 'work') {
      const c = site.categories.find((c) => c.key === cat),
        p = c?.projects.find((p) => p.key === project);
      const header = links(nav)
        .replace('href="/vlog" aria-current="page"', 'href="/vlog"')
        .replace('href="/#work"><fz-copy', 'href="/#work" aria-current="page"><fz-copy');
      shell =
        header +
        '<main id="showcase" class="wrap" data-cat="' +
        esc(cat) +
        '" data-project="' +
        esc(project) +
        '">' +
        (c ? Work.render(site, c, p) : '') +
        '</main>' +
        links(foot);
    } else {
      const article = post ? Journal.article(v, post) : Journal.listing(v);
      shell =
        links(nav) +
        '<main class="wrap journal" id="journal" data-slug="' +
        esc(post?.slug) +
        '" style="' +
        esc(Journal.style(v)) +
        '">' +
        article +
        '</main>' +
        links(foot);
    }
  } else {
    const cards = Work.categories(site);
    shell = shell.replace('<div class="ab-grid ab-skills">', (m) => m + Work.skills(site));
    const jobs = site.jobs
      .map(
        (j) =>
          '<article><div class="ab-employer"><h3>' +
          esc(j.company) +
          '</h3><p>' +
          esc(j.description) +
          '</p></div><div class="ab-job"><h4>' +
          esc(j.role) +
          '</h4><ul>' +
          j.duties
            .split('\n')
            .map((d) => '<li>' + esc(d) + '</li>')
            .join('') +
          '</ul></div></article>',
      )
      .join('');
    shell = shell
      .replace('<div class="cards">', (x) => x + cards)
      .replace('<div class="ab-history">', (x) => x + jobs);
  }
  // Only the original template carries HTML. Escape all authored strings and URLs.
  return shell
    .replace(
      /<fz-copy data-i="(\d+)">[\s\S]*?<\/fz-copy>/g,
      (_, i) => '<fz-copy data-i="' + i + '">' + esc(site.copy[i].text) + '</fz-copy>',
    )
    .replace(/<img [^>]*data-art="([^"]+)"[^>]*>/g, (tag, k) =>
      tag.replace(/src="[^"]*"/, (s) => (site.art[k]?.src ? 'src="' + esc(site.art[k].src) + '"' : s)),
    )
    .replace(/<a [^>]*data-network="([^"]+)"[^>]*>/g, (tag, k) =>
      tag.replace(/href="[^"]*"/, () =>
        safeLink(site.social[k]) ? 'href="' + esc(site.social[k]) + '"' : 'hidden',
      ),
    )
    .replaceAll('fahimzaman550@gmail.com', () => esc(site.email));
}
export default function PortfolioPage({ view, site, slug, base, noIndex, cat, project }) {
  const mounted = useRef(false);
  useEffect(() => {
    let live = true;
    clients[view]().then((module) => {
      if (live && !mounted.current) {
        mounted.current = true;
        module.mount(site);
      }
    });
    return () => {
      live = false;
    };
  }, [view, site]);
  const post = slug ? site.vlog.posts.find((p) => p.slug === slug) : null;
  const meta =
    view === 'vlog'
      ? Journal.metadata(site.vlog, post, base)
      : {
          title: view === 'studio' ? 'Portfolio Studio | Fahim Zaman' : 'Fahim Zaman | My Work',
          desc: site?.copy[11].text || 'Portfolio Studio',
          url: base + '/',
          image: site?.art['Work portrait']?.src
            ? new URL(site.art['Work portrait'].src, base).href
            : null,
        };
  if (view === 'work') {
    const c = site.categories.find((c) => c.key === cat),
      p = c?.projects.find((p) => p.key === project);
    if (c) {
      meta.title = (p?.title || c.title) + ' | Fahim Zaman';
      meta.url = base + Work.url(c, p);
      meta.desc = p?.description || c.description || c.title + ' projects by Fahim Zaman';
      const cover = p ? Work.thumb(c, p) : c.cover.src;
      if (cover) meta.image = new URL(cover, base).href;
    }
  }
  return (
    <>
      <Head>
        <title>{meta.title}</title>
        <meta name="description" content={meta.desc} />
        {noIndex && <meta name="robots" content="noindex,nofollow" />}
        <link rel="icon" data-art="FM logo" href={site?.art['FM logo'].src || '/images/favicon.svg'} />
        {view !== 'studio' && <link rel="canonical" href={meta.url} />}
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.desc} />
        <meta property="og:url" content={meta.url} />
        <meta property="og:type" content={post ? 'article' : 'website'} />
        {meta.image && <meta property="og:image" content={meta.image} />}
        <meta name="twitter:card" content="summary_large_image" />
        {meta.schema && (
          <script
            id="journal-schema"
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(meta.schema).replaceAll('<', '\\u003c') }}
          />
        )}
      </Head>
      <div
        id="portfolio-root"
        dangerouslySetInnerHTML={{ __html: renderShell(site, view, post, cat, project) }}
      />
    </>
  );
}
