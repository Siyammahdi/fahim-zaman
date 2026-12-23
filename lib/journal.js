import { embedURL, socialInfo } from './links';
import { vlogStyle } from './seed';
('use strict');
const Journal = (() => {
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const tidy = (value) =>
    String(value ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 98)
      .replace(/-+$/, '');
  const clip = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0));
  const show = (p, id) => p.status === 'Published' || p.id === id;
  const all = (v, id) => v.posts.filter((p) => show(p, id));
  const active = (v, id) => v.posts.find((p) => p.id === id);
  const href = (p, draft = false) =>
    draft ? '/vlog?draft=1&entry=' + encodeURIComponent(p.id) : '/vlog/' + encodeURIComponent(p.slug);
  function style(v) {
    const t = v.style;
    const rules = ['accent', 'background', 'panel', 'titleColor', 'body'].map(
      (k) => '--j-' + k + ':' + (/^#[a-f0-9]{6}$/i.test(t[k]) ? t[k] : vlogStyle[k]),
    );
    return rules
      .concat([
        '--j-round:' + clip(t.radius, 0, 48) + 'px',
        '--j-cols:' + clip(t.columns, 1, 4),
        '--j-space:' + clip(t.spacing, 10, 60) + 'px',
        '--j-scale:' + clip(t.scale, 75, 145) / 100,
        '--j-ratio:' +
          ({ Square: '1', Landscape: '1.58', Portrait: '0.85', Wide: '1.95' }[t.ratio] || 1.58),
        '--j-font:' + (t.type === 'Editorial' ? 'Display,Georgia,serif' : 'DM,Arial,sans-serif'),
      ])
      .join(';');
  }
  function dateLabel(p, v) {
    return v.style.date && p.date && /^\d{4}-\d\d-\d\d$/.test(p.date)
      ? '<time datetime="' +
          esc(p.date) +
          '">' +
          new Date(p.date + 'T00:00:00Z').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
          }) +
          '</time>'
      : '';
  }
  const arrow =
    '<svg class="j-arrow" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="none"><path d="M6 18 18 6M6 6h12v12"/></svg>';
  const play =
    '<span class="j-play" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z"/></svg></span>';
  const heading = (p) => esc(p.title || 'Untitled post');
  const time = (p) =>
    p.format === 'Video'
      ? p.duration || 'Video'
      : p.format === 'Photos'
        ? 1 + p.images.length === 1
          ? 'Photo'
          : 1 + p.images.length + ' photos'
        : Math.max(1, Math.ceil(p.body.trim().split(/\s+/).length / 215)) + ' min read';
  function cover(p, feature = false) {
    const alt = esc(p.cover.alt || p.title),
      src = p.cover.src;
    const graphic = src
      ? '<img ' +
        (feature ? 'fetchpriority="high"' : 'loading="lazy"') +
        ' alt="' +
        alt +
        '" src="' +
        esc(src) +
        '" style="object-position:50% ' +
        clip(p.focus, 0, 100) +
        '%">'
      : '<span class="j-fallback">' + heading(p) + '</span>';
    return (
      '<div class="j-picture">' +
      graphic +
      (p.format === 'Video' ? play : '') +
      '<span class="j-duration">' +
      esc(time(p)) +
      '</span></div>'
    );
  }
  function card(v, p, feature = false, draft = false) {
    const kind =
      p.format === 'Video' ? 'Watch video' : p.format === 'Photos' ? 'View story' : 'Read post';
    const stamp = dateLabel(p, v);
    return (
      '<a class="j-card ' +
      (feature ? 'j-feature ' + (v.style.position === 'Right' ? 'j-flip' : '') : '') +
      '" href="' +
      href(p, draft) +
      '">' +
      cover(p, feature) +
      '<div class="j-words"><div class="j-meta"><span>' +
      esc(p.topic) +
      '</span>' +
      stamp +
      '</div><h2>' +
      heading(p) +
      '</h2>' +
      (v.style.excerpt && p.summary ? '<p>' + esc(p.summary) + '</p>' : '') +
      (feature ? '<strong class="j-go">' + kind + arrow + '</strong>' : '') +
      '</div></a>'
    );
  }
  function feed(v, topic = '', query = '', draft = false) {
    const posts = all(v).filter(
      (p) =>
        (!topic || p.topic === topic) &&
        [p.topic, p.title, p.summary, p.body, p.format]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
    const lead =
      !topic && !query && v.style.feature && (posts.find((p) => p.id === v.featured) || posts[0]);
    const rest = posts.filter((p) => p !== lead);
    return (
      (lead ? card(v, lead, true, draft) : '') +
      (rest.length
        ? '<div class="j-grid ' +
          (v.style.layout === 'List' ? 'j-list' : '') +
          '">' +
          rest.map((p) => card(v, p, false, draft)).join('') +
          '</div>'
        : '') +
      (!posts.length
        ? '<p class="j-empty">' +
          (topic || query
            ? 'No posts found. Try another topic or search.'
            : 'More stories coming soon.') +
          '</p>'
        : '')
    );
  }
  function listing(v, draft = false) {
    return (
      '<div class="j-intro"><h1>' +
      esc(v.heading) +
      '<i>.</i></h1><p>' +
      esc(v.intro) +
      '</p></div><div class="j-tools"><div class="j-filter" role="group" aria-label="Filter by topic">' +
      ['', ...v.topics]
        .map(
          (topic) =>
            '<button type="button" data-topic="' +
            esc(topic) +
            '" aria-pressed="' +
            !topic +
            '">' +
            esc(topic || 'All') +
            '</button>',
        )
        .join('') +
      '</div><label class="j-search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input aria-label="Search posts" placeholder="Search posts" type="search"></label></div><div class="j-feed" aria-live="polite">' +
      feed(v, '', '', draft) +
      '</div>'
    );
  }
  function article(v, p, draft = false) {
    const video = p.format === 'Video',
      embed = video && (!p.video || p.useLink) && embedURL(p.url);
    const visual = embed
      ? '<iframe class="j-video' +
        (socialInfo(p.url).portrait ? ' j-vertical' : '') +
        '" sandbox="allow-scripts allow-same-origin allow-presentation" title="' +
        heading(p) +
        '" src="' +
        esc(embed) +
        '" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>'
      : video && p.video
        ? '<video class="j-video" controls playsinline preload="metadata" poster="' +
          esc(p.cover.src) +
          '" src="' +
          esc(p.video) +
          '"></video>'
        : p.cover.src
          ? '<img class="j-banner" src="' +
            esc(p.cover.src) +
            '" alt="' +
            esc(p.cover.alt || p.title) +
            '">'
          : '';
    const txt = p.body
      .split(/\n\s*\n/)
      .map((block) =>
        block
          .split(/\n(?=## )/)
          .map((s) =>
            s.startsWith('## ')
              ? '<h2>' +
                esc(s.split('\n')[0].slice(3)) +
                '</h2><p>' +
                esc(s.split('\n').slice(1).join('\n')) +
                '</p>'
              : '<p>' + esc(s) + '</p>',
          )
          .join(''),
      )
      .join('');
    const related = all(v)
      .filter((t) => t.id !== p.id)
      .sort((a, b) => Number(b.topic === p.topic) - Number(a.topic === p.topic))
      .slice(0, 3);
    return (
      '<a class="j-back" href="/vlog' +
      (draft ? '?draft=1' : '') +
      '">← All posts</a><article class="j-story"><div class="j-storytop"><div class="j-meta"><span>' +
      esc(p.topic) +
      '</span>' +
      dateLabel(p, v) +
      '</div><h1>' +
      heading(p) +
      '</h1><p>' +
      esc(p.summary) +
      '</p><div class="j-by">By ' +
      esc(p.author || v.author) +
      ' <span>·</span> ' +
      esc(time(p)) +
      '</div></div>' +
      visual +
      '<div class="j-prose">' +
      txt +
      '</div><div class="j-photos">' +
      p.images
        .map(
          (i) =>
            '<figure><img loading="lazy" src="' +
            esc(i.src) +
            '" alt="' +
            esc(i.alt) +
            '">' +
            (i.alt ? '<figcaption>' + esc(i.alt) + '</figcaption>' : '') +
            '</figure>',
        )
        .join('') +
      '</div></article>' +
      (related.length
        ? '<aside class="j-related"><h2>More from the vlog</h2><div class="j-grid">' +
          related.map((t) => card(v, t, false, draft)).join('') +
          '</div></aside>'
        : '')
    );
  }
  function metadata(v, p, base) {
    const title = p
      ? p.seoTitle || p.title + ' | ' + (p.author || v.author)
      : v.seoTitle || v.heading + ' | ' + v.author;
    const desc = p
      ? p.description || p.summary || p.body.replace(/## /g, '').slice(0, 155)
      : v.description || v.intro;
    const url = new URL(p ? href(p) : '/vlog', base).href;
    const author = p?.author || v.author;
    const file = p ? p.cover.src : (all(v).find((a) => a.id === v.featured) || all(v)[0])?.cover.src;
    const image = file && !file.startsWith('data:') ? new URL(file, base).href : undefined;
    const schema = {
      '@context': 'https://schema.org',
      '@type': p ? 'BlogPosting' : 'Blog',
      name: p ? p.title : v.heading,
      description: desc,
      url,
      image,
      author: { '@type': 'Person', name: author, url: new URL('/#about', base).href },
    };
    if (p)
      Object.assign(schema, {
        headline: p.title,
        datePublished: p.date || undefined,
        articleSection: p.topic,
        articleBody: p.body,
        mainEntityOfPage: url,
      });
    else
      schema.blogPost = all(v).map((t) => ({
        '@type': 'BlogPosting',
        headline: t.title,
        url: new URL(href(t), base).href,
      }));
    return { title, desc, url, author, image, schema };
  }
  return { esc, tidy, all, style, card, listing, feed, article, metadata, href };
})();

export default Journal;
