import collections from './collections.json';
import { embedURL, socialInfo } from './links';

// The same renderers run on the server and in unsaved Studio previews.
export const Work = (() => {
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
    );
  const slug = (s) =>
    String(s || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 96);
  const tint = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? ' style="color:' + c + '"' : '');
  const home = '/#my-work';
  const isStatic = false;
  function nameItems(items) {
    const used = new Set();
    for (const item of items) {
      const base = slug(item.key || item.title) || 'collection';
      let key = base,
        n = 2;
      while (used.has(key)) key = base + '-' + n++;
      used.add(key);
      item.key = key;
    }
  }
  function behance(value) {
    return embedURL(value).match(/^https:\/\/www\.behance\.net\/embed\/project\/(\d+)/)?.[1] || '';
  }
  function savedCollection(site, id, except) {
    if (!id) return;
    return (
      site.categories
        .flatMap((c) => c.projects)
        .find(
          (p) =>
            p !== except &&
            behance(p.url) === id &&
            p.images.length > 1 &&
            (!p.sourceId || p.sourceId === id),
        ) || collections.find((p) => behance(p.url) === id)
    );
  }
  function prepare(site) {
    nameItems(site.categories);
    // Adopt bundled work once, without restoring a later dashboard deletion.
    const branding = site.categories.find((c) => c.key === 'branding');
    if (!site.collectionVersion && branding) {
      for (const project of collections) {
        const id = behance(project.url);
        const found = site.categories
          .flatMap((c) => c.projects)
          .find((p) => behance(p.url) === id || p.key === project.key);
        if (!found) branding.projects.push(structuredClone(project));
        else if (behance(found.url) === id && found.images.length < 2) {
          if (found.images.length && !found.cover?.src) found.cover = found.images[0];
          found.images = structuredClone(project.images);
        }
      }
      site.collectionVersion = 1;
    }
    for (const cat of site.categories) {
      nameItems(cat.projects);
      for (const p of cat.projects) {
        const id = behance(p.url);
        if (id && !p.images.length && !p.sourceId) {
          const local = savedCollection(site, id, p);
          if (local) p.images = structuredClone(local.images);
        }
        if (id && p.images.length && !p.sourceId) p.sourceId = id;
      }
    }
    // Keep the original copy indices reserved so saved edits elsewhere never move.
    if (!Array.isArray(site.expertise)) {
      site.expertise = ['Marketing icon', 'Design icon', 'Editing icon'].map((key, k) => {
        const [title, ...bullets] = site.copy.slice(44 + 4 * k, 48 + 4 * k);
        return {
          title: title.text,
          points: bullets.map((x) => x.text).join('\n'),
          icon: site.art[key],
          titleColor: title.color || '',
          color: bullets[0].color || '',
        };
      });
    }
    for (let i = 44; i <= 59; i++) site.copy[i] = { text: '', section: 'Expertise', kind: 'Reserved' };
    for (const key of ['Marketing icon', 'Design icon', 'Editing icon', 'Web design icon'])
      delete site.art[key];
    return site;
  }
  function url(c, p, draft = false) {
    const cat = encodeURIComponent(c.key),
      project = p ? encodeURIComponent(p.key) : '';
    if (isStatic)
      return (
        '/work.html?category=' +
        cat +
        (project ? '&project=' + project : '') +
        (draft ? '&draft=1' : '')
      );
    return '/work/' + cat + (project ? '/' + project : '') + (draft ? '?draft=1' : '');
  }
  const icon = (key, size = 20) =>
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    {
      arrow: 'M4 12h16m-7-7 7 7-7 7',
      back: 'M20 12H4m7-7-7 7 7 7',
      expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
      play: 'M7 4v16l13-8Z',
      image: 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.01',
      close: 'M6 6l12 12M6 18 18 6',
      grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
      list: 'M3 6h18M3 12h18M3 18h18',
    }[key] +
    '"/></svg>';
  function skills(site) {
    return site.expertise
      .map(
        (item) =>
          '<article>' +
          (item.icon?.src
            ? '<img class="vector ab-symbol ab-strategy" src="' +
              esc(item.icon.src) +
              '" width="72" height="72" alt="' +
              esc(item.icon.alt) +
              '">'
            : '') +
          '<h3' +
          tint(item.titleColor) +
          '>' +
          esc(item.title) +
          '</h3><ul' +
          tint(item.color) +
          '>' +
          item.points
            .split('\n')
            .filter((x) => x.trim())
            .map((x) => '<li>' + esc(x) + '</li>')
            .join('') +
          '</ul></article>',
      )
      .join('');
  }
  function categories(site, draft = false) {
    return site.categories
      .map(
        (c) =>
          '<a class="card" href="' +
          esc(url(c, null, draft)) +
          '"><span class="art">' +
          (c.cover.src
            ? '<img src="' + esc(c.cover.src) + '" alt="' + esc(c.cover.alt) + '">'
            : '<strong class="cover-title">' + esc(c.title) + '</strong>') +
          (c.projects.some(movie)
            ? '<span class="play"><img class="vector" src="/images/icon-play.svg" alt=""></span>'
            : '') +
          '</span><span class="name"' +
          tint(c.titleColor) +
          '>' +
          esc(c.title) +
          '</span><span class="more">' +
          icon('arrow') +
          '</span></a>',
      )
      .join('');
  }
  const back = (href, label) =>
    '<a class="wk-back" href="' + esc(href) + '">' + icon('back', 17) + esc(label) + '</a>';
  const brand = (p) => socialInfo(p.url).brand || '';
  const movie = (p) => p.video || p.film || p.images.some((x) => x.video) || socialInfo(p.url).clip;
  const full = (p) => p.images.length > 0 && (p.continuous ?? !!behance(p.url));
  const label = (p) =>
    full(p)
      ? p.images.length + (p.images.length === 1 ? ' panel' : ' panels')
      : brand(p) ||
        (movie(p) ? 'Video' : p.images.length === 1 ? '1 image' : p.images.length + ' images');
  const thumb = (c, p) => p.cover?.src || p.images.find((item) => item.src)?.src || c.cover.src;
  function tile(c, p, draft) {
    const cover = thumb(c, p);
    return (
      '<a class="wk-tile" href="' +
      esc(url(c, p, draft)) +
      '"><div class="wk-thumb">' +
      (cover
        ? '<img src="' + esc(cover) + '" alt="' + esc(p.cover?.alt || p.images[0]?.alt || '') + '">'
        : '<span class="wk-glyph">' + icon(movie(p) ? 'play' : 'image', 56) + '</span>') +
      '<span class="wk-badge">' +
      icon(movie(p) ? 'play' : 'image', 15) +
      esc(label(p)) +
      '</span></div><div class="wk-info"><h2' +
      tint(p.titleColor) +
      '>' +
      esc(p.title) +
      '</h2>' +
      (p.description ? '<p' + tint(p.color) + '>' + esc(p.description) + '</p>' : '') +
      '<span class="wk-action">View project ' +
      icon('arrow', 18) +
      '</span></div></a>'
    );
  }
  function listing(site, c, draft) {
    const nav = site.categories
      .map(
        (t) =>
          '<a href="' +
          esc(url(t, null, draft)) +
          '"' +
          (c === t ? ' aria-current="page"' : '') +
          '>' +
          esc(t.title) +
          '</a>',
      )
      .join('');
    const n = c.projects.length;
    return (
      back(draft ? '/?draft#my-work' : home, site.copy[12].text) +
      '<div class="wk-heading"><h1' +
      tint(c.titleColor) +
      '>' +
      esc(c.title) +
      '<span>.</span></h1><span>' +
      n +
      (n === 1 ? ' project' : ' projects') +
      '</span></div>' +
      (c.description ? '<p class="wk-desc"' + tint(c.color) + '>' + esc(c.description) + '</p>' : '') +
      '<div class="wk-toolbar"><nav class="wk-tabs" aria-label="Work categories">' +
      nav +
      '</nav>' +
      (n > 1
        ? '<div class="wk-switch"><button aria-label="Grid view" aria-pressed="true">' +
          icon('grid', 17) +
          '</button><button aria-label="List view" aria-pressed="false">' +
          icon('list', 18) +
          '</button></div>'
        : '') +
      '</div><div class="wk-grid' +
      (n === 1 ? ' wk-single' : '') +
      '">' +
      (n
        ? c.projects.map((p) => tile(c, p, draft)).join('')
        : '<p class="wk-empty">Projects coming soon.</p>') +
      '</div>'
    );
  }
  function detail(c, p, draft) {
    const continuous = full(p),
      embed =
        (behance(p.url) && p.images.length) ||
        (!p.useLink && (p.video || p.images.some((x) => x.video)))
          ? ''
          : embedURL(p.url),
      vid = p.video || (p.film ? '/images/selection.mp4' : ''),
      n = c.projects.length,
      i = c.projects.indexOf(p);
    const link = esc(url(c, null, draft));
    const jump =
      '<div class="wk-jump">' +
      back(link, c.title) +
      (n > 1
        ? '<div><a aria-label="Previous project" href="' +
          esc(url(c, c.projects[(i + n - 1) % n], draft)) +
          '">' +
          icon('back', 17) +
          '</a><span>' +
          (i + 1) +
          ' / ' +
          n +
          '</span><a aria-label="Next project" href="' +
          esc(url(c, c.projects[(i + 1) % n], draft)) +
          '">' +
          icon('arrow', 17) +
          '</a></div>'
        : '') +
      '</div>';
    let html =
      jump +
      '<h1' +
      tint(p.titleColor) +
      '>' +
      esc(p.title) +
      '</h1>' +
      (p.description ? '<p class="wk-desc"' + tint(p.color) + '>' + esc(p.description) + '</p>' : '') +
      (continuous
        ? '<div class="wk-caption"><span>' +
          p.images.length +
          ' ' +
          (p.images.length === 1 ? 'panel' : 'panels') +
          '</span>Scroll to explore</div>'
        : '') +
      '<div class="wk-media' +
      (continuous ? ' wk-continuous' : '') +
      '">';
    if (embed) {
      const wide = ['YouTube', 'Vimeo'].includes(brand(p)),
        portrait = socialInfo(p.url).portrait;
      html +=
        '<section class="wk-frame' +
        (portrait ? ' wk-vertical' : wide ? ' wk-wide' : '') +
        '"><div><strong>' +
        brand(p) +
        ' project</strong><button class="wk-expand">' +
        icon('expand', 17) +
        ' Expand</button></div><iframe title="' +
        esc(p.title) +
        '" src="' +
        esc(embed) +
        '" sandbox="allow-scripts allow-same-origin allow-presentation" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></section>';
      if (vid || p.images.length)
        html += '<a href="#local-media" class="wk-local">View uploaded media below ↓</a>';
    }
    if (vid)
      html +=
        '<video id="local-media" controls playsinline preload="metadata"' +
        (thumb(c, p) ? ' poster="' + esc(thumb(c, p)) + '"' : '') +
        ' src="' +
        esc(vid) +
        '"></video>';
    html += p.images
      .map((img, k) =>
        img.video
          ? '<video class="wk-clip" ' +
            (!vid && !k ? 'id="local-media"' : '') +
            ' controls playsinline preload="metadata" aria-label="' +
            esc(img.alt || p.title + ' video ' + (k + 1)) +
            '" src="' +
            esc(img.video) +
            '"></video>'
          : '<button class="wk-shot" ' +
            (!vid && !k ? 'id="local-media"' : '') +
            ' aria-label="Enlarge image ' +
            (k + 1) +
            '"><img ' +
            (k ? 'loading="lazy"' : '') +
            (Number.isInteger(img.width) && Number.isInteger(img.height)
              ? ' width="' + img.width + '" height="' + img.height + '"'
              : '') +
            ' src="' +
            esc(img.src) +
            '" alt="' +
            esc(img.alt || p.title + ' ' + (k + 1)) +
            '"><span>' +
            icon('expand') +
            '</span></button>',
      )
      .join('');
    return (
      html +
      '</div><div class="wk-bottom">' +
      back(link, 'All ' + c.title + ' projects') +
      (n > 1
        ? '<a href="' +
          esc(url(c, c.projects[(i + 1) % n], draft)) +
          '">Next project ' +
          icon('arrow') +
          '</a>'
        : '') +
      '</div>'
    );
  }
  function render(site, c, p, draft = false) {
    return p ? detail(c, p, draft) : listing(site, c, draft);
  }
  function bind(root) {
    const buttons = [...root.querySelectorAll('.wk-switch button')];
    const toggle = (list) => {
      root.querySelector('.wk-grid')?.classList.toggle('wk-list', list);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', Boolean(i) === list));
    };
    if (buttons.length) {
      try {
        toggle(sessionStorage.getItem('work-layout') === 'list');
      } catch {}
      buttons.forEach(
        (b, i) =>
          (b.onclick = () => {
            toggle(!!i);
            try {
              sessionStorage.setItem('work-layout', i ? 'list' : 'grid');
            } catch {}
          }),
      );
    }
    const frame = root.querySelector('.wk-frame'),
      expand = root.querySelector('.wk-expand');
    if (expand) {
      const zoom = () => {
        const active = frame.classList.toggle('wk-full');
        document.documentElement.classList.toggle('wk-lock', active);
        expand.innerHTML = icon(active ? 'close' : 'expand', 17) + (active ? ' Collapse' : ' Expand');
        expand.setAttribute('aria-expanded', active);
      };
      expand.onclick = zoom;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && frame.classList.contains('wk-full')) zoom();
      });
    }
    const clips = root.querySelectorAll('video');
    clips.forEach((v) =>
      v.addEventListener('play', () =>
        clips.forEach((other) => {
          if (other !== v) other.pause();
        }),
      ),
    );
    const shots = [...root.querySelectorAll('.wk-shot')];
    if (!shots.length) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'wk-zoom';
    dlg.setAttribute('aria-label', 'Project images');
    dlg.innerHTML =
      '<button aria-label="Close image">' +
      icon('close') +
      '</button><img alt=""><div><button aria-label="Previous image">' +
      icon('back') +
      '</button><span></span><button aria-label="Next image">' +
      icon('arrow') +
      '</button></div>';
    root.append(dlg);
    const img = dlg.querySelector('img'),
      [close, prev, next] = dlg.querySelectorAll('button');
    let at = 0;
    const show = (i) => {
      img.classList.remove('actual');
      at = (i + shots.length) % shots.length;
      const src = shots[at].querySelector('img');
      img.src = src.src;
      img.alt = src.alt;
      dlg.querySelector('span').textContent = at + 1 + ' / ' + shots.length;
    };
    if (shots.length < 2) dlg.querySelector('div').hidden = true;
    shots.forEach(
      (b, i) =>
        (b.onclick = () => {
          show(i);
          dlg.showModal();
        }),
    );
    close.onclick = () => dlg.close();
    prev.onclick = () => show(at - 1);
    next.onclick = () => show(at + 1);
    dlg.onkeydown = (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    };
    dlg.onclick = (e) => {
      if (e.target === dlg) dlg.close();
    };
    img.onclick = () => img.classList.toggle('actual');
    dlg.onclose = () => img.classList.remove('actual');
  }
  return { prepare, skills, categories, url, render, bind, thumb, behance, savedCollection };
})();
