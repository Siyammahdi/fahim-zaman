// Only extract a recognized public URL. Pasted markup never runs on the site.
function safeLink(value) {
  try {
    const u = new URL(value);
    if (u.protocol === 'https:' && !u.username && !u.password) return u.href;
  } catch {}
  return '';
}
function unpack(value) {
  let s = typeof value === 'string' ? value.trim() : '';
  if (s.startsWith('<')) {
    s =
      s.match(
        /\s(?:data-instgrm-permalink|data-href|cite|src)\s*=\s*["'](https:\/\/[^"']+)["']/i,
      )?.[1] || '';
  }
  return safeLink(s.replace(/&amp;|&#38;/gi, '&'));
}
// A resolved share from this portfolio. Keep the public permalink, never the tracking parameters.
const knownShares = { '/share/r/1GZ7wyM3Vz': 'https://www.facebook.com/reel/1027008803791251' };
function socialInfo(value, depth = 0) {
  const link = unpack(value);
  if (!link || depth > 1) return {};
  const u = new URL(link);
  if (u.port) return {};
  const host = u.hostname.replace(/^(www|m|mobile)\./, '');
  const path = u.pathname.replace(/\/+$/, '');
  const p = path.split('/').filter(Boolean);
  const q = (k) => u.searchParams.get(k) || '';
  const info = (brand, url, src, portrait = false, clip = true) => ({
    brand,
    url,
    src,
    portrait,
    clip,
  });
  const short = (brand, url) => ({ brand, url, short: true });
  if (['youtu.be', 'youtube.com', 'youtube-nocookie.com', 'music.youtube.com'].includes(host)) {
    const id =
      host === 'youtu.be'
        ? p[0]
        : p[0] === 'watch'
          ? q('v')
          : ['shorts', 'live', 'embed'].includes(p[0])
            ? p[1]
            : '';
    if (/^[\w-]{11}$/.test(id))
      return info('YouTube', link, 'https://www.youtube-nocookie.com/embed/' + id, p[0] === 'shorts');
  }
  if (host === 'behance.net') {
    const id = p[0] === 'gallery' ? p[1] : p[0] === 'embed' && p[1] === 'project' ? p[2] : '';
    if (/^\d+$/.test(id))
      return info(
        'Behance',
        link,
        'https://www.behance.net/embed/project/' + id + '?ilo0=1',
        false,
        false,
      );
  }
  if (host === 'instagram.com') {
    const shortPath = /^\/share\/(?:reel\/|p\/)?[\w-]+$/.test(path);
    if (shortPath) return short('Instagram', 'https://www.instagram.com' + path + '/');
    const m = path.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)(?:\/embed(?:\/captioned)?)?$/);
    if (m) {
      const base = 'https://www.instagram.com/' + (m[1] === 'reels' ? 'reel' : m[1]) + '/' + m[2] + '/';
      return info('Instagram', base, base + 'embed/', true, m[1] !== 'p');
    }
  }
  if (host === 'fb.watch' && /^\/[\w-]+$/.test(path))
    return short('Facebook', 'https://fb.watch' + path + '/');
  if (['facebook.com', 'web.facebook.com', 'fb.com'].includes(host)) {
    if (/^\/plugins\/(video|post)\.php$/.test(path)) {
      const nested = socialInfo(q('href'), depth + 1);
      return nested.brand === 'Facebook' ? nested : {};
    }
    if (knownShares[path]) return socialInfo(knownShares[path], depth + 1);
    if (/^\/share\/(?:[prv]\/)?[\w-]+$/.test(path))
      return short('Facebook', 'https://www.facebook.com' + path + '/');
    const base = 'https://www.facebook.com';
    let url,
      clip = false,
      portrait = false;
    const reel = path.match(/^\/(?:[\w.]+\/)?reels?\/(\d+)$/);
    if (reel) {
      url = base + '/reel/' + reel[1];
      clip = portrait = true;
    } else if (/^\/(?:watch|video\.php)$/.test(path) && /^\d+$/.test(q('v'))) {
      url = base + '/watch/?v=' + q('v');
      clip = true;
    } else if (/^\/(?:[\w.]+\/)?videos\/(?:[\w.%~-]+\/)?\d+$/.test(path)) {
      url = base + '/watch/?v=' + p.at(-1);
      clip = true;
    } else if (/^\/(?:[\w.]+\/posts|groups\/[\w.-]+\/(?:permalink|posts))\/[\w.-]+$/.test(path))
      url = base + path;
    else if (
      /^\/(?:story|permalink)\.php$/.test(path) &&
      /^[\w-]+$/.test(q('story_fbid')) &&
      /^\d+$/.test(q('id'))
    )
      url = base + '/permalink.php?story_fbid=' + q('story_fbid') + '&id=' + q('id');
    else if (/^\/photo(?:\.php)?$/.test(path) && /^\d+$/.test(q('fbid')))
      url = base + '/photo.php?fbid=' + q('fbid');
    if (url)
      return info(
        'Facebook',
        url,
        base +
          '/plugins/' +
          (clip ? 'video' : 'post') +
          '.php?href=' +
          encodeURIComponent(url) +
          '&show_text=' +
          !clip +
          '&width=' +
          (portrait ? 360 : 500),
        portrait || !clip,
        clip,
      );
  }
  if (host === 'tiktok.com') {
    const m = path.match(/^\/(?:@[\w.-]+\/(?:video|photo)|player\/v1|embed\/v2)\/(\d+)$/);
    if (m)
      return info(
        'TikTok',
        'https://www.tiktok.com' + path,
        'https://www.tiktok.com/player/v1/' + m[1],
        true,
      );
    if (/^\/t\/[\w-]+$/.test(path)) return short('TikTok', 'https://www.tiktok.com' + path + '/');
  }
  if (['vm.tiktok.com', 'vt.tiktok.com'].includes(host) && /^\/[\w-]+$/.test(path))
    return short('TikTok', 'https://' + host + path + '/');
  if (['vimeo.com', 'player.vimeo.com'].includes(host)) {
    const m = path.match(/^\/(?:video\/)?(\d+)(?:\/([a-z0-9]+))?$/i);
    if (m) {
      const h = m[2] || q('h');
      return info(
        'Vimeo',
        link,
        'https://player.vimeo.com/video/' + m[1] + (/^[a-z0-9]+$/i.test(h) ? '?h=' + h : ''),
      );
    }
  }
  return {};
}
function embedURL(value) {
  return socialInfo(value).src || '';
}
function cleanLink(value) {
  return socialInfo(value).url || value.trim();
}
export { safeLink, embedURL, socialInfo, cleanLink };
