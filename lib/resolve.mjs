import { socialInfo } from './social.mjs';

// Follow provider share redirects only. Every hop is rebuilt from approved public URL formats.
export async function checkSocial(value, request = fetch) {
  let info = socialInfo(value);
  if (!info.brand) return { status: 'unsupported' };
  const brand = info.brand;
  const options = { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(8000) };
  try {
    for (let i = 0; i < 3 && info.short; i++) {
      const res = await request(info.url, options);
      const location = res.headers.get('location');
      await res.body?.cancel();
      if (!location || ![301, 302, 303, 307, 308].includes(res.status)) break;
      const next = socialInfo(new URL(location, info.url).href);
      if (next.brand !== brand || next.url === info.url) break;
      info = next;
    }
    if (info.short) return { status: 'permalink' };
    if (brand === 'Facebook') {
      const res = await request(info.src, {
        ...options,
        headers: { 'Accept-Language': 'en-US,en;q=0.8' },
      });
      if (res.ok && res.body) {
        const decoder = new TextDecoder();
        let text = '';
        for await (const bytes of res.body) {
          text += decoder.decode(bytes, { stream: true });
          if (text.length > 180000) break;
        }
        const plain = text
          .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .replace(/&#0*39;|&apos;|’/gi, "'");
        if (/can't be embedded|cannot be embedded|content owned by someone else/i.test(plain))
          return { url: info.url, status: 'restricted' };
        if (
          /video unavailable|post unavailable|you don't have permission to view|content isn't available/i.test(
            plain,
          )
        )
          return { url: info.url, status: 'unavailable' };
      }
    }
  } catch {
    /* A timeout is not evidence of successful playback. */
  }
  return info.short ? { status: 'permalink' } : { url: info.url, status: 'preview' };
}
