import { $, $$, tag, add, button, picture, ink, cv, api, draft, openDraft } from './tools';
import { safeLink, embedURL } from '../lib/links';
import Journal from '../lib/journal';
import { ensureJournal, vlogStyle } from '../lib/seed';
export function mount(initial) {
  const main = $('#journal'),
    params = new URLSearchParams(location.search),
    isDraft = params.has('draft');
  const site = (isDraft && draft()) || initial;
  const v = ensureJournal(site);
  const slug = params.get('post') || main.dataset.slug;
  const p =
    params.has('entry') && isDraft
      ? v.posts.find((t) => t.id === params.get('entry'))
      : Journal.all(v).find((t) => t.slug === slug);
  main.style.cssText = Journal.style(v);
  document.body.style.backgroundColor = v.style.background;
  document.documentElement.style.setProperty('--lime', v.style.accent);
  for (const e of $$('fz-copy[data-i]')) {
    const item = site.copy[+e.dataset.i];
    if (item) {
      e.textContent = item.text;
      ink(e, item.color);
    }
  }
  for (const e of $$('[data-art]')) {
    const img = site.art[e.dataset.art];
    if (img?.src) {
      if (e.tagName === 'LINK') e.href = img.src;
      else e.src = img.src;
    }
  }
  for (const a of $$('[data-network]')) {
    a.href = safeLink(site.social[a.dataset.network]);
    a.hidden = !site.social[a.dataset.network];
  }
  for (const a of $$('[data-email]')) {
    a.href = 'mailto:' + site.email;
    if (a.textContent.includes('@')) a.textContent = site.email;
  }
  if (!p && (slug || params.has('entry'))) {
    main.innerHTML =
      '<div class="j-intro"><h1>Post unavailable</h1><a href="/vlog">← All posts</a></div>';
    document.title = 'Post unavailable';
    return;
  }
  if (!isDraft && !params.has('post')) {
    bindFeed();
    return;
  }
  const meta = Journal.metadata(v, p, location.href);
  document.title = meta.title;
  $('meta[name=description]').content = meta.desc;
  for (const [prop, val] of Object.entries({
    'og:title': meta.title,
    'og:description': meta.desc,
    'og:type': p ? 'article' : 'website',
    'og:url': meta.url,
    'og:image': meta.image,
  })) {
    let m = $('meta[property="' + prop + '"]');
    if (!m) {
      m = tag('meta');
      m.setAttribute('property', prop);
      document.head.append(m);
    }
    m.content = val || '';
  }
  $('link[rel=canonical]').href = meta.url;
  $('#journal-schema').textContent = JSON.stringify(meta.schema);
  if (isDraft || p?.status === 'Draft') {
    const m = tag('meta');
    m.name = 'robots';
    m.content = 'noindex,nofollow';
    document.head.append(m);
  }
  main.innerHTML = p ? Journal.article(v, p, isDraft) : Journal.listing(v, isDraft);
  bindFeed();
  function bindFeed() {
    if (p) return;
    let topic = '';
    const search = $('.j-search input');
    const update = () => {
      $('.j-feed').innerHTML = Journal.feed(v, topic, search.value, isDraft);
    };
    $$('.j-filter button').forEach(
      (b) =>
        (b.onclick = () => {
          topic = b.dataset.topic;
          $$('.j-filter button').forEach((t) => t.setAttribute('aria-pressed', b === t));
          update();
        }),
    );
    search.oninput = update;
  }
}
