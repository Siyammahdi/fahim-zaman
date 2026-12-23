import { Work } from '../lib/work';
import { $, $$, tag, add, button, picture, ink, cv, api, draft, openDraft } from './tools';
import { safeLink, embedURL } from '../lib/links';
export function mount(initial) {
  const one = $,
    all = $$;
  const site = (location.search === '?draft' && draft()) || initial;
  const { roles, awards, resume: cvData } = site;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wrap = (n, len) => (n + len) % len;
  const root = document.documentElement;
  root.style.setProperty('--lime', site.theme.accent);
  root.style.setProperty('--text', site.theme.heading);
  document.body.style.setProperty('--muted', site.theme.body);
  for (const node of $$('fz-copy')) {
    const item = site.copy[Number(node.dataset.i)];
    node.textContent = item.text;
    const clr =
      item.color || (node.closest('p,li') && site.theme.body !== '#bcbdbb' ? site.theme.body : '');
    ink(node, clr);
  }
  for (const el of $$('[data-art]')) {
    const item = site.art[el.dataset.art];
    if (!item?.src) continue;
    if (el.tagName === 'LINK') {
      el.href = item.src;
      el.removeAttribute('type');
    } else {
      el.src = item.src;
      if (item.alt) el.alt = item.alt;
    }
  }
  for (const el of $$('[data-email]')) {
    el.href = 'mailto:' + site.email;
    if (el.textContent.includes('@')) el.textContent = site.email;
  }
  for (const el of $$('[data-network]')) {
    const url = safeLink(site.social[el.dataset.network]);
    el.hidden = !url;
    if (url) el.href = url;
  }
  for (const el of $$('[placeholder]')) el.placeholder = site.placeholders[el.name] || '';
  $('.roles .service').textContent = roles[0];
  $('.roles .all-services').textContent = roles.join(' · ');
  $('.roles').setAttribute('aria-label', roles.join(', '));
  ink($('.roles'), site.roleColor);
  $('.ab-history').replaceChildren();
  for (const j of site.jobs) {
    const title = tag('h3'),
      url = safeLink(j.url);
    if (url) {
      const a = tag('a', '', j.company);
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      title.append(a);
    } else title.textContent = j.company;
    const dates = [j.start, j.current ? 'Present' : j.end].filter(Boolean).join(' – ');
    const left = add(
      tag('div', 'ab-employer'),
      ink(title, j.titleColor),
      ink(tag('p', '', j.description), j.color),
    );
    const right = add(
      tag('div', 'ab-job'),
      ink(tag('h4', '', j.role), j.titleColor),
      ink(tag('span', '', [dates, j.note].filter(Boolean).join(' · ')), j.dateColor),
      ink(
        add(
          tag('ul'),
          ...j.duties
            .split('\n')
            .filter(Boolean)
            .map((x) => tag('li', '', x)),
        ),
        j.color,
      ),
    );
    $('.ab-history').append(add(tag('article'), left, right));
  }
  $$('.ab-photos button').forEach((b, i) => {
    const a = awards[i];
    const photo = $('img', b);
    photo.src = a.src;
    photo.alt = a.alt;
    b.setAttribute('aria-label', 'Enlarge ' + a.title);
    ink($('strong', b), a.titleColor).textContent = a.title;
    ink(b.lastElementChild, a.color).textContent = a.credit;
  });
  site.albums.forEach((album, i) => {
    const tab = $$('.album-tabs button')[i],
      panel = $('#album-' + i);
    ink(tab, album.titleColor).textContent = album.title;
    ink($('.album-copy', panel), album.color).textContent = album.description;
    const grid = $('.album-grid', panel);
    grid.classList.toggle('trio', album.images.length === 3);
    for (const [k, img] of album.images.entries()) {
      const b = button('');
      b.setAttribute('aria-label', 'Expand ' + (img.alt || album.title + ' ' + (k + 1)));
      const image = picture(img);
      image.loading = 'lazy';
      add(
        grid,
        add(b, image, add(tag('span'), picture({ src: '/images/icon-maximize2.svg' }, 'vector'))),
      );
    }
  });
  const edited = cvData.mode === 'editor';
  if (edited) {
    $('#paper').replaceChildren(cv(cvData));
    const save = $('.save-pdf');
    save.removeAttribute('download');
    save.href = '#resume';
    save.textContent = 'Print / Save PDF';
    save.onclick = (e) => {
      e.preventDefault();
      window.print();
    };
  } else if (cvData.mode === 'upload' && cvData.pdf) {
    const pdfURL = cvData.pdf;
    $('.save-pdf').href = pdfURL;
    $('#paper a').href = pdfURL;
    $('#paper img').remove();
  }

  function navigate() {
    const target = (location.hash && document.getElementById(location.hash.slice(1))) || one('#work');
    const page = target.closest('main') || one('#work');
    const resume = page.id === 'resume';
    all('dialog[open]').forEach((dialog) => dialog.close());
    all('main').forEach((main) => (main.hidden = main !== page));
    all('header,footer,.portfolio-backdrop').forEach((el) => (el.hidden = resume));
    document.body.classList.toggle('in-fun', page.id === 'fun');
    document.body.classList.toggle('in-resume', resume);
    document.title =
      'Fahim Zaman | ' + { work: 'My Work', about: 'About', fun: 'Fun', resume: 'Resume' }[page.id];
    one('.backtop').href = '#' + page.id;
    all('nav a').forEach((a) => {
      if (a.hash === '#' + page.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (
      resume &&
      location.search !== '?edit=1' &&
      !edited &&
      navigator.pdfViewerEnabled &&
      !matchMedia('(pointer:coarse)').matches &&
      one('.resume-paper')
    ) {
      const pdf = document.createElement('iframe');
      pdf.className = 'resume-document';
      pdf.title = 'Fahim Zaman resume';
      pdf.src = one('.save-pdf').getAttribute('href') + '#navpanes=0&zoom=110';
      one('.resume-paper').replaceWith(pdf);
    }
    if (target === page) window.scrollTo({ top: 0, behavior: 'instant' });
    else target.scrollIntoView({ behavior: 'instant' });
  }
  window.addEventListener('hashchange', navigate);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  navigate();
  let roleIndex = 0;
  setInterval(() => {
    if (document.hidden || reduce.matches || one('#work').hidden) return;
    const old = one('.roles .service');
    const next = old.cloneNode(false);
    roleIndex = wrap(roleIndex + 1, roles.length);
    next.textContent = roles[roleIndex];
    old.replaceWith(next);
  }, 3200);
  const layouts = all('.toggle button');
  layouts.forEach(
    (button, i) =>
      (button.onclick = () => {
        one('.cards').classList.toggle('rows', i === 1);
        layouts.forEach((b) => b.setAttribute('aria-pressed', b === button));
      }),
  );

  function controls(dialog, step) {
    one('.bar .circle,.photo-close,.ab-close', dialog).onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'VIDEO') return;
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
    let start;
    dialog.addEventListener('touchstart', (e) => (start = e.touches[0]), { passive: true });
    dialog.addEventListener(
      'touchend',
      (e) => {
        if (!start || e.target.closest('video,.thumbs,.tabs')) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        start = null;
      },
      { passive: true },
    );
  }

  Work.prepare(site);
  $('.cards').innerHTML = Work.categories(site, location.search.includes('draft'));
  $('.ab-skills').innerHTML = Work.skills(site);

  function viewer(dialog, caption) {
    let slides, index;
    const image = one('img:not(.vector)', dialog);
    function step(delta) {
      index = wrap(index + delta, slides.length);
      const photo = slides[index];
      image.src = photo.src;
      image.alt = photo.alt;
      caption(photo, index + 1 + ' / ' + slides.length);
    }
    controls(dialog, step);
    one('[aria-label="Previous photo"]', dialog).onclick = () => step(-1);
    one('[aria-label="Next photo"]', dialog).onclick = () => step(1);
    return (list, initial) => {
      slides = list;
      index = initial;
      step(0);
      dialog.showModal();
    };
  }
  const openAward = viewer(one('.ab-lightbox'), (photo, count) => {
    const title = document.createElement('strong');
    title.textContent = photo.title;
    one('.ab-controls [aria-live]').replaceChildren(
      title,
      document.createElement('br'),
      photo.credit + ' · ' + count,
    );
  });
  all('.ab-photos button').forEach((button, i) => (button.onclick = () => openAward(awards, i)));
  const openPhoto = viewer(one('.photo-view'), (photo, count) => {
    const [name, number] = all('.photo-caption span');
    name.textContent = photo.alt;
    number.textContent = count;
  });
  const tabs = all('.album-tabs button');
  tabs.forEach((tab, i) => {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    const buttons = all('.album-grid button', panel);
    const photos = buttons.map((b) => {
      const image = one('img', b);
      return { src: image.getAttribute('src'), alt: image.alt };
    });
    buttons.forEach((b, k) => (b.onclick = () => openPhoto(photos, k)));
    tab.onclick = () => {
      tabs.forEach((t) => {
        t.tabIndex = t === tab ? 0 : -1;
        t.setAttribute('aria-selected', t === tab);
        document.getElementById(t.getAttribute('aria-controls')).hidden = t !== tab;
      });
    };
    tab.onkeydown = (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const target = tabs[wrap(next, tabs.length)];
      target.focus();
      target.click();
    };
  });

  // A network connection is only needed for external links and sending a request.
  const email = site.email;
  one('.mailrow button').onclick = async () => {
    const status = one('.mailrow [role=status]');
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = 'Copied!';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(one('.mailrow a'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Email selected';
    }
    setTimeout(() => (status.textContent = ''), 2500);
  };
  const form = one('.inquiry');
  const status = $('.meeting-result', form),
    submit = $('[type=submit]', form);
  if (!site.copy[20].text.trim() && location.search !== '?edit=1')
    $('small', form).style.display = 'none';
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    if (new URLSearchParams(location.search).has('draft')) {
      status.hidden = false;
      status.textContent = 'Open the main portfolio to send a request.';
      return;
    }
    const info = Object.fromEntries(new FormData(form));
    status.hidden = false;
    submit.disabled = true;
    status.textContent = 'Saving…';
    try {
      await api('meeting', info);
      status.textContent = 'Thank you! Your meeting request has been received.';
      form.reset();
    } catch (e) {
      status.textContent = e.message + ' You can also email ' + site.email + '.';
    } finally {
      submit.disabled = false;
    }
  };
}
