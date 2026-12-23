import { extractPanels, galleryLink } from '../lib/behance.mjs';
const getPanelLinks = async (url) => (await api('behance', { url })).links;
async function getPanelBytes(url, panel) {
  const result = await fetch('/api/behance', {
    method: 'POST',
    headers: { 'X-Studio': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, panel }),
  });
  if (!result.ok) throw Error('Panel unavailable.');
  return result.blob();
}
import { Work } from '../lib/work';
import { $, $$, tag, add, button, picture, ink, cv, api, draft, openDraft } from './tools';
import { safeLink, embedURL, socialInfo, cleanLink } from '../lib/links';
import Journal from '../lib/journal';
import { ensureJournal, vlogStyle } from '../lib/seed';
export function mount() {
  'use strict';
  let vlogTab = 'Posts',
    postId = '',
    editorTab = 'Write',
    postQuery = '',
    postFilter = 0;
  const byId = () => site.vlog.posts.find((p) => p.id === postId);
  function vlogCheck() {
    const v = site.vlog,
      seen = new Set();
    if (!v.heading.trim() || !v.author.trim() || !v.topics.length)
      throw Error('Add a vlog heading, author and topic.');
    for (const p of v.posts) {
      p.slug = Journal.tidy(p.slug) || Journal.tidy(p.title) || p.id;
      if (seen.has(p.slug)) throw Error('Each post needs a unique URL. Check ' + p.title + '.');
      seen.add(p.slug);
      if (p.status === 'Draft') continue;
      if (!p.title.trim() || !p.topic || !p.date)
        throw Error('Enter a title, topic and date for each published post.');
      if (p.format === 'Video' && !p.video && !embedURL(p.url))
        throw Error('Add a public video link or upload a video for ' + p.title + '.');
      if (p.format === 'Photos' && !p.cover.src)
        throw Error('Choose a cover photo for ' + p.title + '.');
      if (p.format === 'Article' && !p.body.trim())
        throw Error('Add text to ' + p.title + ' or mark it as a draft.');
    }
  }
  function openPost(p) {
    page = 'Vlog';
    vlogTab = 'Posts';
    editorTab = 'Write';
    postId = p?.id || '';
    render(true);
  }
  function newPost() {
    const v = site.vlog;
    const post = {
      id: 'post-' + Date.now(),
      title: '',
      topic: v.topics[0],
      format: 'Article',
      summary: '',
      body: '',
      author: v.author,
      cover: { src: '', alt: '' },
      images: [],
      url: '',
      video: '',
      duration: '',
      date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Dhaka' }),
      slug: '',
      seoTitle: '',
      description: '',
      focus: 50,
      status: 'Draft',
    };
    v.posts.unshift(post);
    changed();
    openPost(post);
  }
  function viewVlog() {
    const tabBar = row(
      ...['Posts', 'Design', 'Topics'].map((t) =>
        btn(
          t,
          () => {
            postId = '';
            vlogTab = t;
            render(true);
          },
          t === vlogTab ? 'dark' : '',
        ),
      ),
    );
    const top = between(tabBar, btn('+ New post', newPost, 'primary'));
    if (byId()) {
      editPost(byId());
      return;
    }
    main.append(top);
    if (vlogTab === 'Design') vlogDesign();
    else if (vlogTab === 'Topics') vlogCategories();
    else listPosts();
  }
  function listPosts() {
    const v = site.vlog;
    const search = input('search', postQuery, 'search');
    search.placeholder = 'Search by title, topic or format';
    search.setAttribute('aria-label', 'Find posts');
    const results = div('journal-list');
    const where = ['All posts', 'Published', 'Draft', 'Featured'];
    function update() {
      results.replaceChildren();
      for (const [i, p] of v.posts.entries()) {
        if (
          ![p.title, p.topic, p.format].join(' ').toLowerCase().includes(postQuery.toLowerCase()) ||
          (postFilter === 3 && p.id !== v.featured) ||
          ([1, 2].includes(postFilter) && p.status !== where[postFilter])
        )
          continue;
        const title = btn(p.title || 'Untitled draft', () => openPost(p), 'post-title');
        const text = div('grow', title, hint([p.topic, p.format, p.date].filter(Boolean).join(' · ')));
        const pic = p.cover.src ? picture(p.cover) : div('no-image', icon('Vlog'));
        const rowEl = div(
          'item',
          pic,
          text,
          tag(
            'span',
            'sticker ' + (p.status === 'Draft' ? 'drafted' : ''),
            p.status === 'Draft' ? 'Draft' : v.featured === p.id ? 'Featured' : 'Published',
          ),
        );
        const star = btn(
          v.featured === p.id ? '★' : '☆',
          () => {
            v.featured = v.featured === p.id ? '' : p.id;
            v.style.feature = !!v.featured;
            changed();
            update();
          },
          'star',
        );
        star.title = v.featured === p.id ? 'Remove featured status' : 'Set as featured';
        star.setAttribute('aria-label', star.title);
        star.disabled = p.status === 'Draft';
        const actions = actionList(
          v.posts,
          i,
          (at) => {
            if (at === -1 && v.featured === p.id) v.featured = '';
            update();
          },
          'post',
        );
        actions.prepend(
          btn('Edit', () => openPost(p), 'dark'),
          star,
        );
        rowEl.append(actions);
        results.append(rowEl);
      }
      if (!results.children.length)
        results.append(hint('No matching posts. Try another filter or create a post.'));
    }
    const filter = select(
      where,
      postFilter,
      (k) => {
        postFilter = k;
        update();
      },
      'Post status',
    );
    search.oninput = () => {
      postQuery = search.value;
      update();
    };
    update();
    main.append(
      panel(
        div('post-filters', search, filter),
        hint(
          'Use the star to feature a post and the arrows to change the order. Drafts stay out of the feed.',
        ),
        results,
      ),
    );
  }
  function tabSelect(obj, key, options, name, reset = false) {
    return label(
      name,
      select(
        options,
        options.indexOf(obj[key]),
        (i) => {
          obj[key] = options[i];
          changed();
          if (reset) render();
          else drawSample();
        },
        name,
      ),
    );
  }
  function switchField(obj, key, caption) {
    const on = input(key, '', 'checkbox');
    on.checked = obj[key];
    on.onchange = () => {
      obj[key] = on.checked;
      changed();
      drawSample();
    };
    return add(tag('label', 'row switchField'), on, caption);
  }
  function slider(obj, key, title, min, max) {
    const el = input(key, obj[key], 'range');
    el.min = min;
    el.max = max;
    const output = tag('span', '', title + ' · ' + obj[key]);
    el.oninput = () => {
      obj[key] = +el.value;
      output.textContent = title + ' · ' + el.value;
      changed();
      drawSample();
    };
    return add(tag('label'), output, el);
  }
  function samplePanel() {
    const preview = tag('iframe', 'live-sample');
    preview.title = 'Live preview';
    preview.setAttribute('sandbox', 'allow-same-origin');
    const mobile = btn(
      'Phone',
      () => {
        preview.classList.toggle('phone');
        mobile.textContent = preview.classList.contains('phone') ? 'Expand' : 'Phone';
      },
      'minor',
    );
    const box = div(
      'live-box',
      between(h('Live preview', 3), row(mobile, btn('Open ↗', previewVlog, 'minor'))),
      preview,
    );
    preview.onload = () => drawSample();
    preview.srcdoc =
      '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/portfolio.css"><link rel="stylesheet" href="/journal.css"><style>body:before{display:none}body{padding:14px}main{pointer-events:none}</style></head><body><main class="journal"></main></body></html>';
    return box;
  }
  function previewVlog() {
    try {
      openDraft(site, '/vlog?draft=1' + (byId() ? '&entry=' + encodeURIComponent(byId().id) : ''));
    } catch (e) {
      say(e.message, true);
    }
  }
  let redrawTimer;
  function drawSample() {
    const frame = $('.live-sample');
    const doc = frame?.contentDocument,
      node = doc?.querySelector('main');
    if (!node || page !== 'Vlog') return;
    const v = site.vlog,
      p = byId();
    node.style.cssText = Journal.style(v);
    doc.body.style.backgroundColor = v.style.background;
    const temp = document.createElement('template');
    temp.innerHTML = p ? Journal.article(v, p, true) : Journal.listing(v, true);
    for (const video of $$('video,iframe', temp.content)) {
      const alt = p?.cover.src
        ? picture(p.cover, 'j-banner')
        : tag('p', '', 'Video · Use Open to play');
      video.replaceWith(alt);
    }
    node.replaceChildren(temp.content);
    const snippet = $('.snippet');
    if (p && snippet) {
      $('.sr-title', snippet).textContent = p.seoTitle || p.title + ' | ' + (p.author || v.author);
      $('.sr-desc', snippet).textContent = p.description || p.summary || p.body.slice(0, 155);
      $('.sr-url', snippet).textContent = decodeURIComponent(
        Journal.href({ ...p, slug: Journal.tidy(p.slug || p.title) || p.id }),
      );
    }
  }
  function editingBox(box) {
    const area = div('edit-split', box, samplePanel());
    area.addEventListener('input', () => {
      clearTimeout(redrawTimer);
      redrawTimer = setTimeout(drawSample, 180);
    });
    main.append(area);
  }
  function editPost(p) {
    const v = site.vlog;
    const editor = panel(
      row(
        ...['Write', 'Media', 'SEO'].map((t) =>
          btn(
            t,
            () => {
              editorTab = t;
              render();
            },
            editorTab === t ? 'dark' : '',
          ),
        ),
      ),
    );
    const saveStatus = tabSelect(p, 'status', ['Draft', 'Published'], 'Visibility', true);
    main.append(
      between(
        btn('‹ All posts', () => openPost(null)),
        row(
          btn('Duplicate', () => {
            const clone = structuredClone(p);
            clone.id = 'post-' + Date.now();
            clone.slug = clone.id;
            clone.title += ' (copy)';
            clone.status = 'Draft';
            v.posts.unshift(clone);
            changed();
            openPost(clone);
          }),
          btn('Preview post ↗', previewVlog),
        ),
      ),
    );
    if (editorTab === 'Write') {
      const date = input('date', p.date, 'date');
      date.oninput = () => {
        p.date = date.value;
        changed();
      };
      editor.append(
        field(p, 'title', 'Post title', 2),
        div('two', tabSelect(p, 'format', ['Article', 'Photos', 'Video'], 'Format', true), saveStatus),
        tabSelect(p, 'topic', v.topics, 'Topic'),
        field(p, 'summary', 'Short description', 3),
        field(p, 'body', 'Post content', 11),
        hint('Start a line with ## for a heading. Leave a blank line between paragraphs.'),
        field(p, 'author', 'Author'),
        label('Publish date', date),
      );
      const feature = btn(v.featured === p.id ? '★ Featured post' : '☆ Make featured', () => {
        v.featured = v.featured === p.id ? '' : p.id;
        v.style.feature = !!v.featured;
        changed();
        render();
      });
      feature.disabled = p.status === 'Draft';
      editor.append(
        feature,
        btn(
          'Next · Media →',
          () => {
            editorTab = 'Media';
            render(true);
          },
          'dark',
        ),
      );
    } else if (editorTab === 'Media') {
      if (p.format === 'Video') {
        const status = hint('');
        const checks = div('stack');
        const check = () => socialPreview(p, linkField, status, checks, !!p.video, true);
        const linkField = field(p, 'url', 'Public video link', 0, (s) => {
          p.url = cleanLink(s);
          if (socialInfo(p.url).brand) p.useLink = true;
          if (p.url !== s) linkField.querySelector('input').value = p.url;
          check();
        });
        check();

        const loadVideo = btn('Upload MP4 / WebM', () =>
          chooseFile('video/mp4,video/webm', async (f) => {
            if (!['video/mp4', 'video/webm'].includes(f.type) || f.size > 40 * 1024 * 1024)
              throw Error('Use MP4 or WebM up to 40 MB.');
            const src = (await api('upload', f)).src;
            p.video = src;
            p.url = '';
            changed();
            render();
          }),
        );
        editor.append(
          linkField,
          status,
          checks,
          loadVideo,
          hint('Up to 40 MB. Pasting a new link selects online playback.'),
        );
        if (p.video)
          editor.append(
            btn(
              'Remove video file',
              () => {
                p.video = '';
                changed();
                render();
              },
              'danger',
            ),
          );
        editor.append(field(p, 'duration', 'Duration label (e.g. 0:16)'));
      }
      editor.append(
        media(p.cover, 'Cover image'),
        slider(p, 'focus', 'Vertical focus', 0, 100),
        gallery(p.images),
        btn(
          'Next · SEO →',
          () => {
            editorTab = 'SEO';
            render(true);
          },
          'dark',
        ),
      );
    } else {
      const snippet = div(
        'snippet',
        tag('small', 'sr-url'),
        tag('div', 'sr-title'),
        tag('p', 'sr-desc'),
      );
      editor.append(
        field(p, 'slug', 'URL slug'),
        hint('Use a short, unique name. If left empty, the title is used on save.'),
        field(p, 'seoTitle', 'Search title', 2),
        field(p, 'description', 'Meta description', 4),
        field(p.cover, 'alt', 'Cover image alt text'),
        h('Search preview', 3),
        snippet,
        hint(
          'The title and summary are used by default. Drafts stay private. Published posts are added to the sitemap.',
        ),
      );
    }
    editingBox(editor);
  }
  function vlogDesign() {
    const v = site.vlog,
      t = v.style;
    const tabs = panel(
      h('Page introduction', 3),
      field(v, 'heading', 'Heading'),
      field(v, 'intro', 'Introduction', 3),
      field(v, 'author', 'Default author'),
      h('Layout', 3),
      div(
        'two',
        tabSelect(t, 'layout', ['Grid', 'List'], 'Layout'),
        tabSelect(t, 'columns', [2, 3, 4], 'Columns'),
      ),
      tabSelect(t, 'position', ['Left', 'Right'], 'Featured image side'),
      tabSelect(t, 'ratio', ['Landscape', 'Portrait', 'Square', 'Wide'], 'Cover shape'),
      tabSelect(t, 'type', ['Modern', 'Editorial'], 'Headline font'),
      switchField(t, 'feature', 'Show featured post'),
      switchField(t, 'date', 'Show post dates'),
      switchField(t, 'excerpt', 'Show descriptions'),
      slider(t, 'scale', 'Headline size (%)', 75, 145),
      slider(t, 'radius', 'Corner radius', 0, 48),
      slider(t, 'spacing', 'Card spacing', 10, 60),
      h('Colors', 3),
      ...Object.entries({
        accent: 'Accent',
        background: 'Background',
        panel: 'Featured panel',
        titleColor: 'Headings',
        body: 'Body text',
      }).map(([key, title]) => {
        const block = color(t, key, title, vlogStyle[key]);
        $('button', block).onclick = () => {
          t[key] = vlogStyle[key];
          changed();
          render();
        };
        return block;
      }),
      btn('Restore original design', () => {
        v.style = { ...vlogStyle };
        changed();
        render();
      }),
      h('Vlog page SEO', 3),
      field(v, 'seoTitle', 'Page title'),
      field(v, 'description', 'Meta description', 3),
    );
    editingBox(tabs);
  }
  function vlogCategories() {
    const v = site.vlog,
      box = panel(
        h('Manage topics'),
        hint('Renaming a topic also updates the posts in it. Move posts before removing their topic.'),
      );
    function apply(i, name) {
      name = name.trim();
      if (
        !name ||
        name.toLowerCase() === 'all' ||
        v.topics.some((t, k) => i !== k && t.toLowerCase() === name.toLowerCase())
      )
        return say('Choose a unique topic name.', true);
      if (i === -1) v.topics.push(name);
      else {
        v.posts.filter((p) => p.topic === v.topics[i]).forEach((p) => (p.topic = name));
        v.topics[i] = name;
      }
      changed();
      render();
    }
    for (const [i, t] of v.topics.entries()) {
      const el = input('topic', t),
        used = v.posts.filter((p) => p.topic === t).length;
      const ops = actionList(v.topics, i, () => render(), 'topic');
      ops.lastChild.disabled = used > 0 || v.topics.length === 1;
      box.append(
        between(
          div('grow', label(t + ' · ' + used + ' posts', el)),
          row(
            btn('Rename', () => apply(i, el.value)),
            ops,
          ),
        ),
      );
    }
    const name = input('topic');
    name.placeholder = 'New topic';
    box.append(
      row(
        div('grow', name),
        btn('+ Add topic', () => apply(-1, name.value), 'dark'),
      ),
    );
    main.append(box);
  }
  ('use strict');
  function expertiseEditor() {
    const list = site.expertise;
    main.append(
      between(
        hint('These cards appear in About. Add one service per card and one detail per line.'),
        btn(
          '+ Add expertise',
          () => {
            list.unshift({ title: 'New expertise', points: '', icon: { src: '', alt: '' } });
            changed();
            render(true);
            const first = $('input[name=title]', main);
            first.focus();
            first.select();
          },
          'primary',
        ),
      ),
    );
    if (!list.length) main.append(hint('No expertise cards yet. The Tools section stays visible.'));
    list.forEach((item, i) => {
      const controls = actionList(list, i, () => render(), 'expertise card');
      const card = panel(
        between(h(item.title || 'Untitled service', 3), controls),
        div(
          'two',
          stack(
            field(
              item,
              'title',
              'Service title',
              0,
              (s) => ($('h3', card).textContent = s || 'Untitled service'),
            ),
            field(item, 'points', 'Details, one per line', 5),
            row(color(item, 'titleColor', 'Title'), color(item, 'color', 'Details', '#bcbdbb')),
          ),
          stack(
            media(item.icon, 'Service icon'),
            item.icon.src
              ? btn(
                  'Remove icon',
                  () => {
                    item.icon = { src: '', alt: '' };
                    changed();
                    render();
                  },
                  'minor',
                )
              : hint('Optional. A square image works best.'),
          ),
        ),
      );
      main.append(card);
    });
  }

  function copyEditor() {
    const options = [...new Set(site.copy.map((x) => x.section))];
    const areaNames = {
      'Work intro': 'work',
      'Work gallery': 'my-work',
      'Book a meeting': 'contact',
      'Fun intro': 'fun',
      'About intro': 'about',
      'My story': 'story',
      Experience: 'experience',
      Expertise: 'expertise',
      Recognition: 'awards',
      Education: 'education',
      'Project invitation': 'about',
      Footer: 'footer',
      'Resume reader': 'resume',
    };
    const current = areaNames[section] || 'work';
    const frame = tag('iframe', 'copy-live');
    frame.title = 'Page preview';
    const fields = div('stack'),
      sections = select(
        options,
        options.indexOf(section),
        (k) => {
          section = options[k];
          render(true);
        },
        'Choose section',
      );
    const titleFor = {
      4: 'Introduction',
      5: 'Services label',
      6: 'Company label',
      7: 'Current company',
      8: 'Location label',
      9: 'Location',
      10: 'Bio heading',
      11: 'Short bio',
      13: 'First line',
      14: 'Second line',
      15: 'Invitation',
      20: 'Confirmation note',
      24: 'First name',
      25: 'Last name',
      26: 'Bio headline',
      27: 'Description',
      28: 'Job title & company',
      29: 'Location',
      32: 'Story opening',
    };
    const pick = (i) => {
      const item = site.copy[i];
      if (!item) return;
      if (item.section !== section) {
        section = item.section;
        render(true);
      }
      const control = $(
        '[data-edit="' + i + '"] textarea, [data-edit="' + i + '"] input[type=text]',
        main,
      );
      if (control) {
        control.focus({ preventScroll: true });
        control.scrollIntoView({ block: 'center' });
      }
    };
    function sync() {
      const doc = frame.contentDocument;
      if (!doc?.body) return;
      doc.documentElement.style.setProperty('--lime', site.theme.accent);
      doc.documentElement.style.setProperty('--text', site.theme.heading);
      doc.body.style.setProperty('--muted', site.theme.body);
      for (const el of $$('fz-copy', doc)) {
        const item = site.copy[+el.dataset.i];
        if (!item) continue;
        el.textContent = item.text;
        el.style.color =
          item.color ||
          (el.closest('p,li') && site.theme.body !== baseTheme.body ? site.theme.body : '');
      }
    }
    frame.onload = () => {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const css = tag(
        'style',
        '',
        'fz-copy{cursor:text}fz-copy:hover,fz-copy.selected{background:#e0ff4b2e;box-shadow:0 0 0 2px #cee64180;display:inline} *{scroll-behavior:auto!important}',
      );
      doc.head.append(css);
      doc.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          const el = e.target.closest('fz-copy') || e.target.querySelector(':scope > fz-copy');
          if (el) pick(Number(el.dataset.i));
        },
        true,
      );
      setTimeout(() => {
        if (!frame.isConnected) return;
        sync();
        const first = site.copy.findIndex((x) => x.section === section);
        const el = $('fz-copy[data-i="' + first + '"]', doc);
        if (el && section !== 'Work intro' && section !== 'Navigation')
          el.parentElement.scrollIntoView({ block: 'center' });
      }, 300);
    };
    frame.src = '/?edit=1#' + current;
    const display = div(
      'live-box',
      between(
        h('Page preview', 3),
        btn(
          'Phone view',
          (e) => {
            frame.classList.toggle('phone');
            e.target.textContent = frame.classList.contains('phone') ? 'Expand' : 'Phone view';
          },
          'minor',
        ),
      ),
      hint('Click a line in the preview to edit it.'),
      frame,
    );
    const search = input('find', '', 'search');
    search.placeholder = 'Find text anywhere…';
    search.setAttribute('aria-label', 'Find text anywhere');
    const results = div('search-hits');
    search.oninput = () => {
      results.replaceChildren();
      const term = search.value.trim().toLowerCase();
      if (!term) return;
      site.copy
        .map((x, i) => ({ ...x, i }))
        .filter((x) => x.text.toLowerCase().includes(term))
        .slice(0, 8)
        .forEach((x) =>
          results.append(
            btn(x.section + ' · ' + x.text.slice(0, 58), () => {
              search.value = '';
              results.replaceChildren();
              pick(x.i);
            }),
          ),
        );
      if (!results.childElementCount) results.append(hint('No text found. Try a shorter phrase.'));
    };
    if (section === 'Expertise')
      fields.append(btn('Manage expertise cards', () => go('Expertise'), 'dark'));
    const picker = panel(search, results, label('Page section', sections));
    const palette = tag('details', 'panel');
    palette.append(
      tag('summary', '', 'Site colors'),
      stack(
        color(site.theme, 'accent', 'Accent', baseTheme.accent),
        color(site.theme, 'heading', 'Headings', baseTheme.heading),
        color(site.theme, 'body', 'Body', baseTheme.body),
      ),
    );
    for (const [i, item] of site.copy.entries()) {
      if (item.section !== section || item.kind === 'Reserved') continue;
      const initial = structuredClone(item);
      const control = field(
        item,
        'text',
        titleFor[i] || item.kind,
        item.text.length > 60 ? Math.min(9, Math.ceil(item.text.length / 42) + 1) : 0,
      );
      const fieldEl = $('textarea,input', control);
      fieldEl.onfocus = () => {
        const doc = frame.contentDocument;
        if (!doc?.body) return;
        for (const el of $$('.selected', doc)) el.classList.remove('selected');
        const el = $('fz-copy[data-i="' + i + '"]', doc);
        if (el) {
          el.classList.add('selected');
          el.scrollIntoView({ block: 'center' });
        }
      };
      const swatch = color(item),
        undo = btn(
          'Undo field',
          () => {
            item.text = initial.text;
            item.color = initial.color;
            fieldEl.value = item.text;
            $('input', swatch).value = item.color || '#f6f6f6';
            changed();
            sync();
          },
          'minor',
        );
      const row = div('copyrow stack', control, between(swatch, undo));
      row.dataset.edit = i;
      fields.append(row);
    }
    if (section === 'Work intro')
      fields.append(
        field(
          { services: site.roles.join('\n') },
          'services',
          'Rotating services, one per line',
          5,
          (s) =>
            (site.roles = s
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)),
        ),
        color(site, 'roleColor', 'Services', site.theme.accent),
      );
    if (section === 'Book a meeting')
      for (const k of Object.keys(site.placeholders))
        fields.append(field(site.placeholders, k, 'Placeholder for ' + k));
    const panelArea = stack(picker, palette, panel(fields));
    panelArea.addEventListener('input', sync);
    panelArea.addEventListener('click', (e) => {
      if (e.target.closest('button')) sync();
    });
    main.append(div('edit-split', panelArea, display));
  }
  ('use strict');
  const app = $('#app'),
    notice = $('#notice');
  const icons = {
    Expertise: 'M12 3L15 9L22 10L17 15L18 22L12 19L6 22L7 15L2 10L9 9Z',
    Vlog: 'M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4ZM10 8L16 12L10 16Z',
    Overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    Projects: 'M3 6Q3 4 5 4H10L12 7H20Q22 7 22 9L21 19Q21 20 19 20H5Q3 20 3 18ZM3 10H21',
    'Page text': 'M4 7V4H20V7M12 4V20M8 20H16',
    'Photos & logo':
      'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM3 17L9 11L14 16L17 13L21 17M16 7a1.5 1.5 0 1 0 .01 0',
    'Fun albums':
      'M3 8Q3 6 5 6H8L10 3H14L16 6H19Q21 6 21 8V18Q21 20 19 20H5Q3 20 3 18ZM12 9a4 4 0 1 0 .1 0',
    Experience: 'M3 7H21V20H3ZM9 7V4H15V7M3 11Q12 15 21 11M12 12V15',
    Resume: 'M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H15',
    'Social links':
      'M10 13Q7 10 11 6L13 4Q17 1 20 4Q23 7 20 11L17 14M14 11Q17 14 13 18L11 20Q7 23 4 20Q1 17 4 13L7 10',
    Inbox: 'M3 14L6 4H18L21 14V20H3ZM3 14H9L10 16H14L15 14H21',
    Account: 'M12 3a4 4 0 1 0 .01 0M4 21V19Q4 14 12 14T20 19V21',
    close: 'M5 5L19 19M19 5L5 19',
    menu: 'M3 6H21M3 12H21M3 18H21',
    out: 'M10 4H4V20H10M9 12H21M16 7L21 12L16 17',
    up: 'M12 20V4M5 11L12 4L19 11',
    down: 'M12 4V20M5 13L12 20L19 13',
    add: 'M12 4V20M4 12H20',
    edit: 'M4 20L5 15L17 3L21 7L9 19ZM14 6L18 10',
    arrow: 'M4 12H20M13 5L20 12L13 19',
  };
  function icon(key) {
    const ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg'),
      p = document.createElementNS(ns, 'path');
    for (const [name, value] of Object.entries({
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.7,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    }))
      svg.setAttribute(name, value);
    p.setAttribute('d', icons[key]);
    return add(svg, p);
  }
  const div = (cls, ...kids) => add(tag('div', cls), ...kids),
    row = (...k) => div('row', ...k),
    between = (...k) => div('between', ...k),
    stack = (...k) => div('stack', ...k),
    panel = (...k) => div('panel stack', ...k);
  const h = (s, n = 2) => tag('h' + n, '', s),
    hint = (t) => tag('p', 'sub', t),
    btn = (s, fn, cls = '') => button(s, fn, cls);
  function ib(key, label, fn, cls = '') {
    const b = btn('', fn, cls);
    b.title = label;
    b.setAttribute('aria-label', label);
    return add(b, icon(key));
  }
  function jump(title, fn) {
    return add(btn(title, fn, 'dark'), icon('arrow'));
  }
  function link(text, url, cls = 'btn') {
    const a = tag('a', cls, text);
    a.href = url;
    return a;
  }
  let timer;
  function say(text, error = false) {
    clearTimeout(timer);
    notice.textContent = text;
    notice.className = error ? 'error' : '';
    notice.hidden = false;
    timer = setTimeout(() => (notice.hidden = true), 4500);
  }
  let session,
    site,
    version,
    box,
    page = 'Overview',
    dirty = false,
    main,
    saveBtn,
    flag,
    sidebar,
    section = 'Work intro',
    which = 0,
    catIndex = -1,
    projIndex = -1;
  function changed() {
    dirty = true;
    if (flag) {
      flag.textContent = 'Unsaved changes';
      saveBtn.disabled = false;
    }
  }
  function input(name, value = '', type = 'text') {
    const el = tag('input');
    el.name = name;
    el.type = type;
    el.value = value;
    return el;
  }
  function label(name, el) {
    return add(tag('label'), tag('span', '', name), el);
  }
  function field(obj, key, name, lines = 0, cb) {
    const el = lines ? tag('textarea') : input(key);
    if (lines) el.rows = lines;
    el.value = obj[key] || '';
    el.oninput = () => {
      obj[key] = el.value;
      changed();
      if (cb) cb(el.value);
    };
    return label(name, el);
  }
  function color(obj, key = 'color', text = 'Text', fallback = '#f6f6f6') {
    const el = input(key, obj[key] || fallback, 'color');
    el.setAttribute('aria-label', text + ' color');
    el.oninput = () => {
      obj[key] = el.value;
      changed();
    };
    return div(
      'color',
      text,
      el,
      btn('Reset', () => {
        el.value = fallback;
        obj[key] = fallback === baseTheme[key] ? fallback : '';
        changed();
      }),
    );
  }
  const baseTheme = { accent: '#deff40', heading: '#f7f7f7', body: '#bcbdbb' };
  function select(items, current, fn, title = 'Choose') {
    const menu = tag('select');
    menu.setAttribute('aria-label', title);
    for (const [i, v] of items.entries()) menu.add(new Option(v, i, false, current === i));
    menu.onchange = () => fn(Number(menu.value));
    return menu;
  }
  function authForm(change = false, initial = false) {
    const f = tag('form', 'stack'),
      err = tag('div', 'error');
    err.hidden = true;
    const user = input('user', session?.user || ''),
      pass = input('password', '', 'password'),
      newpass = input('newPassword', '', 'password'),
      repeat = input('repeat', '', 'password');
    user.autocomplete = 'username';
    pass.autocomplete = 'current-password';
    newpass.autocomplete = repeat.autocomplete = 'new-password';
    user.required = pass.required = true;
    user.pattern = '[A-Za-z0-9_.\\-]{3,48}';
    if (change) {
      newpass.required = repeat.required = true;
      newpass.minLength = 12;
    }
    const send = tag('button', 'primary', change ? 'Save & sign in again' : 'Sign in');
    send.type = 'submit';
    if (!change || initial) f.append(picture({ src: '/images/favicon.svg', alt: 'FM' }));
    f.append(
      h(
        change ? (initial ? 'Secure your account' : 'Login details') : 'Portfolio Studio',
        change && !initial ? 2 : 1,
      ),
      hint(
        change
          ? 'Use 3–48 letters, numbers, dots, hyphens or underscores for your ID. Choose a password of at least 12 characters.'
          : 'Sign in to manage your portfolio.',
      ),
      label('Login ID', user),
      label(change ? 'Current password' : 'Password', pass),
    );
    if (change) f.append(label('New password', newpass), label('Confirm new password', repeat));
    f.append(err, send);
    if (!change && session?.setup)
      f.append(hint('Run npm run admin in the project terminal to create your private login.'));
    if (!change || initial) f.append(link('Back to portfolio', './', ''));
    f.onsubmit = async (event) => {
      event.preventDefault();
      send.disabled = true;
      try {
        if (change && newpass.value !== repeat.value) throw Error('Your passwords do not match.');
        if (change && !checkDiscard()) return;
        const result = await api(change ? 'account' : 'login', Object.fromEntries(new FormData(f)));
        if (change) {
          dirty = false;
          sessionStorage.removeItem('draft');
          session = {};
          showAuth();
          say('Login updated. Sign in again.');
        } else {
          session = result;
          await start();
        }
      } catch (e) {
        err.textContent = e.message;
        err.hidden = false;
      } finally {
        send.disabled = false;
      }
    };
    return f;
  }
  function showAuth() {
    app.replaceChildren(div('sign', authForm(!!session?.first, !!session?.first)));
  }
  function checkDiscard() {
    return !dirty || confirm('Discard unsaved changes?');
  }
  async function logout() {
    if (!checkDiscard()) return;
    await api('logout', {});
    sessionStorage.removeItem('draft');
    dirty = false;
    location.reload();
  }
  function validation() {
    if (pendingMedia) throw Error('Finish importing media before saving.');
    Work.prepare(site);
    if (site.expertise.some((x) => !x.title.trim())) throw Error('Give each expertise card a title.');

    vlogCheck();
    if (site.vlog.posts.find((p) => p.id === site.vlog.featured)?.status !== 'Published')
      site.vlog.featured = '';
    for (const cat of site.categories) {
      if (!cat.title.trim()) throw Error('Give every category a name.');
      for (const p of cat.projects) {
        if (p.url && !embedURL(p.url) && !p.video && !p.images.some((x) => x.video))
          throw Error('Use a supported public project link for ' + p.title + '.');
        if (!p.title.trim() || !(p.images.length || p.film || p.video || p.url))
          throw Error('Add a project title and a link or image in ' + cat.title + '.');
      }
    }
    if (!site.roles.length) throw Error('Add at least one rotating service.');
    if (site.albums.some((a) => !a.title.trim())) throw Error('Name each Fun album.');
    if (site.jobs.some((a) => !a.company.trim() || !a.role.trim()))
      throw Error('Enter the employer and role for each job.');
  }
  let saving = false;
  async function save() {
    if (saving) return;
    saving = true;
    try {
      validation();
      saveBtn.disabled = true;
      flag.textContent = 'Saving…';
      const snapshot = JSON.stringify(site);
      const response = await api('publish', { site, version });
      version = response.version;
      dirty = JSON.stringify(site) !== snapshot;
      flag.textContent = dirty ? 'Unsaved changes' : 'All changes saved';
      say('Changes saved. Refresh any open portfolio tabs.');
    } catch (e) {
      say(e.message, true);
      flag.textContent = 'Not saved';
    } finally {
      saving = false;
      saveBtn.disabled = !dirty;
    }
  }
  function preview() {
    Work.prepare(site);
    if (page === 'Projects' && site.categories[catIndex]) {
      const c = site.categories[catIndex];
      try {
        openDraft(site, Work.url(c, c.projects[projIndex], true));
      } catch (e) {
        say(e.message, true);
      }
      return;
    }
    if (page === 'Vlog') return previewVlog();
    const where =
      page === 'Resume'
        ? 'resume'
        : ['Experience', 'Expertise'].includes(page)
          ? 'about'
          : page === 'Fun albums'
            ? 'fun'
            : page === 'Projects'
              ? 'my-work'
              : page === 'Page text' &&
                  [
                    'About intro',
                    'My story',
                    'Experience',
                    'Expertise',
                    'Recognition',
                    'Education',
                    'Project invitation',
                  ].includes(section)
                ? 'about'
                : 'work';
    try {
      openDraft(site, '/?draft#' + where);
    } catch (e) {
      say(e.message, true);
    }
  }
  async function start() {
    if (!session?.user || session.first) {
      showAuth();
      return;
    }

    const state = await api('studio');
    site = state.site;
    ensureJournal(site);
    Work.prepare(site);
    if (location.hash === '#expertise') page = 'Expertise';
    if (location.hash === '#vlog') page = 'Vlog';
    version = state.version;
    box = await api('inbox');
    const nav = tag('nav');
    sidebar = add(
      tag('aside', 'side'),
      div('brand', picture(site.art['FM logo']), tag('span', '', 'Studio')),
      nav,
    );
    const pages = [
      'Overview',
      'Projects',
      'Vlog',
      'Page text',
      'Photos & logo',
      'Fun albums',
      'Experience',
      'Expertise',
      'Resume',
      'Social links',
      'Inbox',
      'Account',
    ];
    for (const name of pages) {
      if (name === 'Projects') nav.append(tag('small', '', 'Portfolio'));
      if (name === 'Inbox') nav.append(tag('small', '', 'Workspace'));
      const b = btn('', () => go(name));
      b.dataset.page = name;
      add(b, icon(name), name);
      nav.append(b);
    }
    sidebar.append(
      div(
        'identity',
        picture(site.art['Work portrait']),
        tag('strong', '', session.user),
        ib('out', 'Sign out', logout),
      ),
    );
    flag = hint('All changes saved');
    saveBtn = btn('Save changes', save, 'primary');
    saveBtn.disabled = true;
    const top = add(
      tag('header', 'top'),
      ib('menu', 'Open menu', () => sidebar.classList.toggle('open'), 'menu'),
      link('Portfolio ↗', './', 'portfolio-link'),
      flag,
      btn('Preview ↗', preview),
      saveBtn,
    );
    main = tag('main', 'stack');
    const work = div('workspace', top, main);
    work.addEventListener('click', (e) => {
      if (!e.target.closest('.menu')) sidebar.classList.remove('open');
    });
    app.replaceChildren(sidebar, work);
    go(page);
  }
  function go(name) {
    page = name;
    history.replaceState(
      history.state,
      '',
      name === 'Vlog' ? '/admin#vlog' : name === 'Expertise' ? '/admin#expertise' : '/admin',
    );
    sidebar.classList.remove('open');
    if (name === 'Vlog') {
      postId = '';
      vlogTab = 'Posts';
    }
    if (name === 'Projects') catIndex = projIndex = -1;
    if (name === 'Inbox' || name === 'Overview') refreshBox();
    render(true);
  }
  function render(top = false) {
    for (const b of $$('[data-page]')) b.classList.toggle('active', b.dataset.page === page);
    main.replaceChildren();
    if (top) window.scrollTo(0, 0);
    const views = {
      Overview: overview,
      Vlog: viewVlog,
      Projects: projects,
      'Page text': copyEditor,
      'Photos & logo': artEditor,
      'Fun albums': albums,
      Experience: jobs,
      Expertise: expertiseEditor,
      Resume: resume,
      'Social links': social,
      Inbox: inbox,
      Account: () => main.append(panel(authForm(true), btn('Sign out', logout))),
    };
    if (page !== 'Overview') main.append(h(page, 1));
    views[page]();
  }
  function overview() {
    const count = site.categories.reduce((s, c) => s + c.projects.length, 0),
      photos = site.albums.reduce((s, a) => s + a.images.length, 0);
    const unread = box.messages.filter((m) => !m.seen).length;
    const stats = div('four');
    for (const [key, label, total] of [
      ['Inbox', 'Unread requests', unread],
      ['Projects', 'Categories', site.categories.length],
      ['Projects', 'Projects', count],
      ['Fun albums', 'Album photos', photos],
    ]) {
      stats.append(
        add(
          btn('', () => go(key), 'panel stat'),
          between(tag('span', '', label), icon(key)),
          tag('strong', '', String(total)),
        ),
      );
    }
    const portfolio = panel(
      between(
        h('Work categories'),
        btn('View all', () => go('Projects'), 'minor'),
      ),
    );
    for (const [i, c] of site.categories.slice(0, 5).entries()) {
      const a = div('item');
      if (c.cover.src) a.append(picture(c.cover));
      a.append(
        div(
          'grow',
          h(c.title, 3),
          hint(c.projects.length + (c.projects.length === 1 ? ' project' : ' projects')),
        ),
        ib('edit', 'Edit ' + c.title, () => {
          page = 'Projects';
          catIndex = i;
          projIndex = -1;
          render(true);
        }),
      );
      portfolio.append(a);
    }
    const inboxCard = panel(
      between(
        h('Meeting requests'),
        btn('Open inbox', () => go('Inbox'), 'minor'),
      ),
    );
    if (!box.messages.length) inboxCard.append(hint('New meeting requests will appear here.'));
    for (const m of box.messages.slice(0, 3))
      inboxCard.append(
        div(
          'item',
          div('grow', h(m.name, 3), hint(m.details.slice(0, 76))),
          tag('span', 'sticker', m.seen ? 'Read' : 'New'),
        ),
      );
    main.append(
      between(
        div(
          '',
          tag('p', 'eyebrow', 'Portfolio overview'),
          h('Welcome, ' + session.user.charAt(0).toUpperCase() + session.user.slice(1), 1),
        ),
        row(btn('+ New category', newCategory), btn('+ New post', newPost, 'dark')),
      ),
      stats,
      div(
        'dashboard',
        portfolio,
        stack(
          inboxCard,
          panel(
            h('Quick edits'),
            ...['Vlog', 'Page text', 'Photos & logo', 'Experience', 'Resume'].map((key) =>
              add(
                btn(key, () => go(key)),
                icon('arrow'),
              ),
            ),
          ),
        ),
      ),
    );
  }
  function actionList(arr, i, onChange = () => render(), what = 'item') {
    function move(by) {
      const at = i + by;
      [arr[at], arr[i]] = [arr[i], arr[at]];
      changed();
      onChange(at);
    }
    const up = ib('up', 'Move up', () => move(-1)),
      down = ib('down', 'Move down', () => move(1));
    up.disabled = !i;
    down.disabled = i === arr.length - 1;
    return div(
      'tools',
      up,
      down,
      btn(
        'Remove',
        () => {
          if (confirm('Remove this ' + what + '? Save changes to apply.')) {
            arr.splice(i, 1);
            changed();
            onChange(-1);
          }
        },
        'danger',
      ),
    );
  }
  window.addEventListener('beforeunload', (event) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  function chooseFile(accept, onfile, multiple = false) {
    const input = tag('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = async () => {
      try {
        if (input.files.length) await onfile(multiple ? Array.from(input.files) : input.files[0]);
      } catch (e) {
        say(e.message, true);
      }
    };
    input.click();
  }
  const accept = 'image/png,image/jpeg,image/webp';
  async function upload(file, pdf = false) {
    if (file.size > 12 * 1024 * 1024) throw Error('File exceeds 12 MB.');
    if (pdf ? file.type !== 'application/pdf' : !accept.split(',').includes(file.type))
      throw Error('Unsupported file type.');
    if (!pdf) {
      const bmp = await createImageBitmap(file);
      const size = bmp.width * bmp.height;
      bmp.close();
      if (size > 42000000) throw Error('Choose an image under 42 megapixels.');
    }
    return (await api('upload', file)).src;
  }
  function media(item, name = '', actions = null) {
    const box = div('panel stack media');
    if (name) box.append(h(name, 3));
    if (item.src) box.append(picture(item, 'cover'));
    const replace = btn(item.src ? 'Replace' : 'Upload', () =>
      chooseFile(accept, async (file) => {
        item.src = await upload(file);
        changed();
        render();
      }),
    );
    const tools = row(replace);
    if (item.src) tools.append(btn('Crop / resize', () => crop(item)));
    box.append(tools);
    if (item.src) box.append(field(item, 'alt', 'Description / alt text'));
    if (actions) box.append(actions);
    return box;
  }
  function gallery(array) {
    const grid = div('three');
    for (const [i, item] of array.entries())
      grid.append(
        media(
          item,
          '',
          actionList(array, i, () => render(), 'image'),
        ),
      );
    const addFiles = btn(
      '+ Upload photos',
      () =>
        chooseFile(
          accept,
          async (files) => {
            try {
              for (const file of files) {
                array.push({ src: await upload(file), alt: '' });
                changed();
              }
            } finally {
              render();
            }
          },
          true,
        ),
      'dark',
    );
    return stack(between(h('Photos', 3), addFiles), grid);
  }
  async function crop(item) {
    const dlg = $('#crop'),
      im = picture(item);
    try {
      await im.decode();
    } catch {
      say('Unable to read the image.', true);
      return;
    }
    const canvas = tag('canvas'),
      ctx = canvas.getContext('2d');
    const make = (k, v, min, max, type = 'range') => {
      const el = input(k, v, type);
      el.min = min;
      el.max = max;
      return el;
    };
    const w = make('width', Math.min(3000, im.naturalWidth), 16, 4096, 'number');
    const height = make(
      'height',
      Math.max(16, Math.round((+w.value * im.naturalHeight) / im.naturalWidth)),
      16,
      4096,
      'number',
    );
    const zoom = make('zoom', 100, 25, 400),
      x = make('x', 50, 0, 100),
      y = make('y', 50, 0, 100);
    const keep = input('lock', '', 'checkbox');
    keep.checked = true;
    let ratio = im.naturalWidth / im.naturalHeight;
    const size = (n) => Math.max(16, Math.min(4096, Math.round(+n) || 16));
    function draw() {
      canvas.width = size(w.value);
      canvas.height = size(height.value);
      const W = canvas.width,
        H = canvas.height;
      const factor = (Math.max(W / im.naturalWidth, H / im.naturalHeight) * zoom.value) / 100;
      const a = im.naturalWidth * factor,
        b = im.naturalHeight * factor;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, ((W - a) * x.value) / 100, ((H - b) * y.value) / 100, a, b);
    }
    w.oninput = () => {
      if (keep.checked) height.value = size(w.value / ratio);
      draw();
    };
    height.oninput = () => {
      if (keep.checked) w.value = size(height.value * ratio);
      draw();
    };
    keep.onchange = () => {
      ratio = +w.value / +height.value;
    };
    for (const el of [zoom, x, y]) el.oninput = draw;
    let start;
    canvas.onpointerdown = (e) => {
      start = [e.clientX, e.clientY, +x.value, +y.value];
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!start) return;
      x.value = start[2] - ((e.clientX - start[0]) * 100) / canvas.clientWidth;
      y.value = start[3] - ((e.clientY - start[1]) * 100) / canvas.clientHeight;
      draw();
    };
    canvas.onpointerup = canvas.onpointercancel = () => (start = null);
    const err = tag('p', 'error');
    err.hidden = true;
    const apply = btn(
      'Use edited image',
      () => {
        apply.disabled = true;
        draw();
        canvas.toBlob(
          async (file) => {
            try {
              if (!file) throw Error('Choose a smaller size.');
              item.src = await upload(file);
              changed();
              dlg.close();
              render();
            } catch (e) {
              err.textContent = e.message;
              err.hidden = false;
            } finally {
              apply.disabled = false;
            }
          },
          'image/webp',
          0.94,
        );
      },
      'primary',
    );
    const presets = row(
      ...[
        ['Original', im.naturalWidth / im.naturalHeight],
        ['Square', 1],
        ['4:5', 0.8],
        ['16:9', 16 / 9],
      ].map(([name, r]) =>
        btn(
          name,
          () => {
            ratio = r;
            keep.checked = true;
            w.value = size(Math.min(im.naturalWidth, 3000, 4096 * r));
            height.value = size(w.value / r);
            zoom.value = 100;
            x.value = y.value = 50;
            draw();
          },
          'minor',
        ),
      ),
    );
    dlg.replaceChildren(
      stack(
        between(
          h('Crop & resize'),
          ib('close', 'Cancel', () => dlg.close()),
        ),
        div('cropstage', canvas),
        presets,
        div('two', label('Width (px)', w), label('Height (px)', height)),
        row(keep, 'Lock aspect ratio'),
        div('three', label('Zoom', zoom), label('Horizontal', x), label('Vertical', y)),
        err,
        between(hint('Drag to reposition. Changes apply to this image only.'), apply),
      ),
    );
    draw();
    dlg.showModal();
  }
  function newCategory() {
    site.categories.push({
      title: 'New category',
      description: '',
      cover: { src: '', alt: '' },
      projects: [],
    });
    changed();
    page = 'Projects';
    catIndex = site.categories.length - 1;
    projIndex = -1;
    render(true);
  }
  function rename(obj) {
    return stack(
      field(obj, 'title', 'Title'),
      field(obj, 'description', 'Description', 3),
      row(color(obj, 'titleColor', 'Title'), color(obj, 'color', 'Description', '#bcbdbb')),
    );
  }
  let pendingMedia = 0;
  const projectTypes = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm';
  async function uploadPanel(f) {
    if (!projectTypes.split(',').includes(f.type)) throw Error('Use JPG, PNG, WebP, GIF, MP4 or WebM.');
    if (f.type.startsWith('video/')) {
      if (f.size > 40 * 1024 * 1024) throw Error('Each video can be up to 40 MB.');
      return { video: (await api('upload', f)).src, alt: '' };
    }
    if (f.size > 12 * 1024 * 1024) throw Error('Each image or GIF can be up to 12 MB.');
    const bmp = await createImageBitmap(f);
    const width = bmp.width,
      height = bmp.height;
    bmp.close();
    if (width * height > 42000000) throw Error('Choose an image under 42 megapixels.');
    return { src: (await api('upload', f)).src, width, height, alt: '', gif: f.type === 'image/gif' };
  }
  function projectSequence(p) {
    const grid = div('three');
    const notice = hint(
      'Add images, animated GIFs and videos in reading order. Move panels with the arrows.',
    );
    const choose = btn(
      '+ Add media',
      () =>
        chooseFile(
          projectTypes,
          async (files) => {
            if (pendingMedia) throw Error('Please wait for the current upload.');
            pendingMedia++;
            try {
              const items = [];
              for (const f of files) {
                notice.textContent = 'Uploading ' + (items.length + 1) + ' of ' + files.length + '…';
                items.push(await uploadPanel(f));
              }
              p.images.push(...items);
              if (items.some((x) => x.video)) p.useLink = false;
              p.continuous ??= true;
              if (Work.behance(p.url)) p.sourceId = Work.behance(p.url);
              changed();
              render();
            } finally {
              pendingMedia--;
              notice.textContent = 'Select your project files to add media.';
            }
          },
          true,
        ),
      'dark',
    );
    const join = input('gapless', '', 'checkbox');
    join.checked = p.continuous ?? !!Work.behance(p.url);
    join.onchange = () => {
      p.continuous = join.checked;
      changed();
    };
    for (const [i, item] of p.images.entries()) {
      const type = item.video ? 'Video' : item.gif || /\.gif$/.test(item.src) ? 'GIF' : 'Image';
      const card = div('panel stack media', h(i + 1 + ' · ' + type, 3));
      if (item.video) {
        const v = tag('video', 'preview-media');
        v.controls = true;
        v.playsInline = true;
        v.preload = 'metadata';
        v.src = item.video;
        card.append(v);
      } else card.append(picture(item, 'cover'));
      const tools = row(
        btn('Replace', () =>
          chooseFile(projectTypes, async (file) => {
            pendingMedia++;
            try {
              const replacement = await uploadPanel(file);
              replacement.alt = item.alt;
              const ix = p.images.indexOf(item);
              if (ix >= 0) {
                p.images[ix] = replacement;
                changed();
                render();
              }
            } finally {
              pendingMedia--;
            }
          }),
        ),
      );
      if (type === 'Image') tools.append(btn('Crop / resize', () => crop(item)));
      card.append(
        tools,
        field(item, 'alt', item.video ? 'Video description' : 'Description / alt text'),
        actionList(p.images, i, () => render(), 'panel'),
      );
      grid.append(card);
    }
    return panel(
      between(h('Project sequence', 3), choose),
      notice,
      hint('JPG, PNG, WebP or GIF up to 12 MB each. MP4 or WebM up to 40 MB each.'),
      row(join, 'Continuous layout without gaps'),
      grid,
    );
  }
  const resolveSocial = (url) => api('social', { url });
  function socialPreview(p, fieldBox, status, tools, local, isVlog = false) {
    const original = p.url;
    const info = socialInfo(original);
    const inputBox = fieldBox.querySelector('input');

    const prompt = ' Paste a different public link for this video that allows embedding.';
    status.setAttribute('role', 'status');
    tools.replaceChildren();
    const warn = (message) => {
      status.textContent = message;
      status.style.color = '#9b3c18';
    };
    status.style.color = '';
    if (local && original && info.brand) {
      const toggle = btn(p.useLink ? 'Use local video' : 'Play from link', () => {
        p.useLink = !p.useLink;
        changed();
        render();
      });
      if (!p.useLink) {
        status.textContent = 'Local video selected. Switch to play directly from this link.';
        tools.append(toggle);
        return;
      }
    }
    if (!original) {
      status.textContent = local
        ? 'Local video selected.'
        : isVlog
          ? 'Paste a public video link.'
          : 'Leave empty for an uploaded project.';
      return;
    }
    if (!info.brand) {
      warn('Paste a direct public post, Reel, video or supported embed code.');
      return;
    }
    const current = () => status.isConnected && p.url === original && inputBox.isConnected;
    function display(result) {
      const resolved = socialInfo(p.url);
      tools.replaceChildren();
      if (!resolved.src) {
        warn(
          'Open the shared post and copy its full address from the browser, or paste the official embed code.' +
            prompt,
        );
        return;
      }
      status.textContent =
        resolved.brand +
        ' link recognized. Test playback before saving. Public posts can still restrict embedding.';
      if (result === 'restricted')
        warn(
          'Facebook reported a content rights restriction on this video. A different link to the same Reel will not fix it.' +
            prompt,
        );
      if (result === 'unavailable')
        warn(
          'Facebook did not return a playable embed. Check the post’s visibility and embedding permissions.' +
            prompt,
        );
      if (local && p.useLink)
        tools.append(
          btn('Use local video', () => {
            p.useLink = false;
            changed();
            render();
          }),
        );
      tools.append(
        btn('Test embed', () => {
          const iframe = tag('iframe', 'previewframe');
          iframe.title = resolved.brand + ' preview';
          iframe.src = resolved.src;
          iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
          iframe.allow = 'fullscreen; encrypted-media; picture-in-picture';
          iframe.allowFullscreen = true;
          iframe.style.cssText =
            'display:block;margin:auto;width:100%;border:0;max-width:' +
            (resolved.portrait ? '500px;height:70vh' : '840px;aspect-ratio:16/9;height:auto');
          tools.replaceChildren(iframe);
        }),
      );
    }
    if (!info.short) display();
    else status.textContent = 'Checking the shared address…';
    if (info.short || info.brand === 'Facebook') {
      setTimeout(async () => {
        if (!current()) return;
        let result;
        try {
          result = await resolveSocial(original);
        } catch {
          result = { status: 'preview' };
        }
        if (!current()) return;
        if (result.url && result.url !== original) {
          p.url = result.url;
          inputBox.value = p.url;
          changed();
        }
        if (!tools.querySelector('iframe')) display(result.status);
        else if (result.status === 'restricted')
          warn('Facebook reported a content rights restriction on this video.' + prompt);
      }, 320);
    }
  }

  function projectSource(p) {
    const status = hint(''),
      preview = div('stack');
    const url = field(p, 'url', 'Public project URL', 0, (text) => {
      p.url = cleanLink(text);
      if (socialInfo(p.url).brand) p.useLink = true;
      if (text !== p.url) url.querySelector('input').value = p.url;
      showLink(true);
    });
    url.querySelector('input').placeholder = 'Paste a public link or embed code';
    let timer,
      token = 0;
    const progress = hint('');
    progress.setAttribute('role', 'status');
    function showLink(auto = false) {
      clearTimeout(timer);
      const run = ++token;
      const id = Work.behance(p.url);
      const src = embedURL(p.url);
      preview.replaceChildren();
      progress.textContent = '';
      if (!id) {
        socialPreview(p, url, status, preview, !!p.video || p.images.some((x) => x.video));
        return;
      }

      const cached = Work.savedCollection(site, id, p);
      const attached = p.images.length && (!p.sourceId || p.sourceId === id);
      status.textContent = attached
        ? p.images.length + ' local panels · Scroll through the project below.'
        : p.images.length
          ? 'Different link. Import to replace the current sequence.'
          : 'Behance project · Import public artwork or add your own files.';
      const load = async (copied = null) => {
        if (run !== token || pendingMedia) return;
        if (p.images.length && !confirm('Replace the existing sequence after a successful import?'))
          return;
        const source = p.url;
        const current = () => run === token && source === p.url && preview.isConnected;
        pendingMedia++;
        saveBtn.disabled = true;
        try {
          progress.textContent = 'Reading public project…';
          const items = [];
          if (cached && !copied) items.push(...structuredClone(cached.images));
          else {
            const links = copied || (await getPanelLinks(source));
            if (links.length < 2) throw Error('Only a cover or no artwork was provided.');
            for (const link of links) {
              if (!current()) return;
              progress.textContent =
                'Importing panel ' + (items.length + 1) + ' of ' + links.length + '…';
              const file = await getPanelBytes(source, link);
              items.push(await uploadPanel(file));
            }
          }
          if (!current()) return;
          p.images = items;
          p.sourceId = id;
          p.continuous = true;
          if (!p.title || p.title === 'New project')
            p.title =
              cached?.title ||
              galleryLink(source)?.url.split('/')[5]?.replaceAll('-', ' ') ||
              'Behance project';
          changed();
          render();
          say(items.length + ' panels ready. Review the order and save changes.');
        } catch (e) {
          if (current())
            progress.textContent =
              'Could not import the full sequence. Paste the copied project below or use Add media. Your existing files are unchanged.';
        } finally {
          pendingMedia--;
          saveBtn.disabled = !dirty || pendingMedia > 0;
        }
      };
      const button = btn(cached ? 'Use saved project' : 'Import from Behance', () => load(), 'dark');
      preview.append(row(button), progress);
      if (!cached) {
        const paste = tag('textarea');
        paste.rows = 2;
        paste.placeholder = 'Optional: paste copied project content here';
        paste.setAttribute('aria-label', 'Paste copied Behance artwork');
        paste.onpaste = (e) => {
          e.preventDefault();
          const links = extractPanels(
            e.clipboardData.getData('text/html') || e.clipboardData.getData('text/plain'),
            id,
          );
          if (links.length < 2)
            progress.textContent = 'No image sequence found. Use Add media to choose your files.';
          else load(links);
        };
        const help = tag('details');
        help.append(
          tag('summary', '', 'If Behance shows only a cover'),
          hint(
            'Scroll to the end on Behance, select all and copy the page. Paste here to import its images. Add videos separately.',
          ),
          paste,
        );
        preview.append(help);
      }
      if (auto && !p.images.length) {
        if (cached) {
          p.images = structuredClone(cached.images);
          p.sourceId = id;
          p.continuous = true;
          if (!p.title || p.title === 'New project') p.title = cached.title;
          changed();
          render();
          return;
        }
        timer = setTimeout(() => {
          if (preview.isConnected) load();
        }, 450);
      }
    }
    showLink();
    return stack(
      url,
      hint(
        'Facebook, Instagram, YouTube, TikTok, Vimeo or Behance. For short links that do not resolve, paste the original post URL.',
      ),
      status,
      preview,
    );
  }

  function projects() {
    const cats = site.categories,
      c = cats[catIndex];
    if (!c) {
      main.append(
        between(
          hint('Create a category, then add individual projects inside it.'),
          btn('+ New category', newCategory, 'dark'),
        ),
      );
      const grid = div('two');
      cats.forEach((item, i) => {
        const box = panel();
        if (item.cover.src) box.append(picture(item.cover, 'preview-media'));
        box.append(
          between(
            h(item.title),
            tag(
              'span',
              'sticker',
              item.projects.length + (item.projects.length === 1 ? ' project' : ' projects'),
            ),
          ),
          between(
            jump('Edit category', () => {
              catIndex = i;
              projIndex = -1;
              render(true);
            }),
            actionList(cats, i, () => render(), 'category and its projects'),
          ),
        );
        grid.append(box);
      });
      main.append(grid);
      return;
    }
    const p = c.projects[projIndex];
    if (!p) {
      main.append(
        row(
          btn('‹ All categories', () => {
            catIndex = -1;
            render(true);
          }),
        ),
        panel(div('two', rename(c), media(c.cover, 'Thumbnail'))),
      );
      const box = panel(
        between(
          h('Projects in this category'),
          btn(
            '+ Add project',
            () => {
              c.projects.push({
                title: 'New project',
                description: '',
                images: [],
                url: '',
                film: false,
              });
              projIndex = c.projects.length - 1;
              changed();
              render(true);
            },
            'dark',
          ),
        ),
      );
      c.projects.forEach((item, i) =>
        box.append(
          div(
            'item',
            div(
              'grow',
              h(item.title, 3),
              hint(
                item.url
                  ? 'Linked project'
                  : item.film || item.video
                    ? 'Portfolio video'
                    : item.images.length + ' photos',
              ),
            ),
            btn('Edit', () => {
              projIndex = i;
              render(true);
            }),
            actionList(c.projects, i, () => render(), 'project'),
          ),
        ),
      );
      main.append(box);
      return;
    }
    const uploadVideo = btn('Upload MP4 / WebM', () =>
      chooseFile('video/mp4,video/webm', async (f) => {
        if (!['video/mp4', 'video/webm'].includes(f.type) || f.size > 40 * 1024 * 1024)
          throw Error('Choose a video up to 40 MB.');
        p.video = (await api('upload', f)).src;
        p.film = false;
        changed();
        render();
      }),
    );
    const videoPanel = panel(h('Opening video', 3), uploadVideo);
    if (p.video || p.film) {
      const vid = tag('video', 'preview-media');
      vid.controls = true;
      vid.src = p.video || '/images/selection.mp4';
      videoPanel.append(
        vid,
        btn(
          'Remove video',
          () => {
            p.video = '';
            p.film = false;
            changed();
            render();
          },
          'danger',
        ),
      );
    }

    p.cover ??= { src: '', alt: '' };
    const box = panel(rename(p), media(p.cover, 'Project thumbnail'), projectSource(p));
    if (p.film || p.hasFilm) {
      const check = input('film', '', 'checkbox');
      check.checked = !!p.film;
      check.onchange = () => {
        p.film = check.checked;
        p.hasFilm = true;
        changed();
      };
      box.append(row(check, 'Show original montage'));
    }
    main.append(
      row(
        btn('‹ ' + c.title, () => {
          projIndex = -1;
          render(true);
        }),
      ),
      box,
      projectSequence(p),
      ...(p.video || p.film ? [videoPanel] : []),
    );
  }
  function albums() {
    const a = site.albums[which];
    main.append(
      row(
        ...site.albums.map((album, k) =>
          btn(
            album.title || 'Untitled',
            () => {
              which = k;
              render();
            },
            which === k ? 'dark' : '',
          ),
        ),
      ),
      panel(rename(a), gallery(a.images)),
    );
  }
  function artEditor() {
    main.append(
      hint(
        'Edit your logo, portraits, icons and award photos here. Category covers and projects are in Projects. Personal photos are in Fun albums.',
      ),
      row(
        btn('Projects', () => go('Projects')),
        btn('Fun albums', () => go('Fun albums')),
      ),
    );
    const grid = div('three');
    for (const [key, v] of Object.entries(site.art)) grid.append(media(v, key));
    main.append(
      grid,
      h('Awards & recognition'),
      div(
        'three',
        ...site.awards.map((a) =>
          stack(
            media(a),
            field(a, 'title', 'Award title'),
            field(a, 'credit', 'Company & year'),
            row(color(a, 'titleColor', 'Title'), color(a, 'color', 'Credit')),
          ),
        ),
      ),
    );
  }
  function jobs() {
    const list = site.jobs;
    main.append(
      between(
        hint('Expand an employer to edit the role, work dates and responsibilities.'),
        btn(
          '+ Add experience',
          () => {
            list.unshift({
              company: 'New company',
              role: '',
              description: '',
              url: '',
              start: '',
              end: '',
              current: true,
              note: '',
              duties: '',
            });
            changed();
            render();
            $('details', main).open = true;
          },
          'dark',
        ),
      ),
    );
    list.forEach((job, i) => {
      const el = tag('details', 'panel'),
        title = tag('summary', '', job.company + '  ·  ' + job.role);
      const end = field(job, 'end', 'End date'),
        check = input('current', '', 'checkbox');
      check.checked = job.current;
      end.hidden = job.current;
      check.onchange = () => {
        job.current = check.checked;
        end.hidden = job.current;
        changed();
      };
      const fields = stack(
        div('two', field(job, 'company', 'Company'), field(job, 'role', 'Role')),
        field(job, 'description', 'Company description', 3),
        field(job, 'url', 'Company website (optional)'),
        div('two', field(job, 'start', 'Start date'), end),
        row(check, 'I currently work here'),
        field(job, 'note', 'Date note (optional)'),
        field(job, 'duties', 'Responsibilities, one per line', 5),
        row(
          color(job, 'titleColor', 'Titles'),
          color(job, 'color', 'Body'),
          color(job, 'dateColor', 'Dates', site.theme.accent),
        ),
        actionList(list, i, () => render(), 'job'),
      );
      main.append(add(el, title, fields));
    });
  }
  function social() {
    main.append(
      panel(
        h('Contact information'),
        field(site, 'email', 'Public contact email'),
        ...['WhatsApp', 'Instagram', 'Behance'].map((k) => field(site.social, k, k + ' URL')),
        hint(
          'Use full https:// links. Clear a social link to hide it. The private notification address is separate.',
        ),
      ),
    );
  }
  function resume() {
    const v = site.resume,
      modes = ['original', 'editor', 'upload'];
    main.append(
      panel(
        label(
          'Public resume',
          select(['Original PDF', 'Editable resume', 'My uploaded PDF'], modes.indexOf(v.mode), (i) => {
            v.mode = modes[i];
            changed();
            render();
          }),
        ),
        hint(
          'Keep the original, edit your structured resume, or replace the PDF. Your edits stay saved when you switch modes.',
        ),
      ),
    );
    if (v.mode === 'editor') {
      const box = panel(
        h('Resume details'),
        hint('Choose Preview to print or save the edited resume as a PDF.'),
      );
      for (const [key, title, lines] of [
        ['title', 'Full name'],
        ['position', 'Professional title'],
        ['location', 'Location'],
        ['email', 'Email'],
        ['intro', 'Summary', 3],
        ['experience', 'Work history, blank line between jobs', 14],
        ['skills', 'Expertise', 4],
        ['tools', 'Tools', 3],
        ['awards', 'Recognition', 3],
        ['education', 'Education', 5],
        ['languages', 'Languages', 3],
      ])
        box.append(field(v, key, title, lines));
      box.append(btn('Preview resume ↗', preview, 'dark'));
      main.append(box);
    } else {
      const file = v.mode === 'original' ? '/images/Fahim-Zaman-Resume.pdf' : v.pdf;
      if (v.mode === 'upload')
        main.append(
          btn(
            'Choose PDF',
            () =>
              chooseFile('application/pdf', async (f) => {
                v.pdf = await upload(f, true);
                changed();
                render();
              }),
            'dark',
          ),
        );
      if (file) {
        const a = link('Open PDF ↗', file);
        a.target = '_blank';
        a.rel = 'noopener';
        main.append(a);
      }
    }
  }
  async function refreshBox() {
    try {
      box = await api('inbox');
      if (page === 'Inbox' || page === 'Overview') render();
    } catch (e) {
      say(e.message, true);
    }
  }
  function inbox() {
    main.append(
      between(
        hint(
          box.destination
            ? 'Email notifications go to ' + box.destination + '.'
            : 'Inbox active. Email notifications are off until configured.',
        ),
        btn('Refresh', refreshBox),
      ),
    );
    if (!box.messages.length)
      main.append(
        panel(
          h('No requests yet'),
          hint('Meeting details will appear here, even if your email service is unavailable.'),
        ),
      );
    for (const m of box.messages) {
      const card = panel(
        between(h(m.name), tag('span', 'sticker', m.seen ? 'Read' : 'Unread')),
        hint(m.email + '  ·  ' + new Date(m.created).toLocaleString()),
        tag('p', 'message', m.details),
        hint('Email status: ' + m.delivery),
        row(
          link(
            'Reply by email',
            'mailto:' + encodeURIComponent(m.email).replace('%40', '@') + '?subject=Meeting%20request',
            'btn dark',
          ),
          btn(m.seen ? 'Mark unread' : 'Mark read', async () => {
            try {
              await api('read', { id: m.id, seen: !m.seen });
              await refreshBox();
            } catch (e) {
              say(e.message, true);
            }
          }),
        ),
      );
      if (!m.seen) card.classList.add('unread');
      main.append(card);
    }
  }
  (async () => {
    try {
      session = await api('session');
      await start();
    } catch {
      app.replaceChildren(
        div(
          'loading',
          h('Connection unavailable'),
          hint('Restart the server or reload the dashboard.'),
          link('Back to portfolio', './'),
        ),
      );
    }
  })();
}
