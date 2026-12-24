/* Ambil link TikTok dari teks bebas (teks "Bagikan" sering berisi kalimat tambahan) */
export function extractTikTokUrl(text) {
  for (const candidate of String(text).match(/(https?:\/\/)?[\w.-]*tiktok\.com\/[^\s]+/gi) ?? []) {
    try {
      const url = new URL(/^https?:/i.test(candidate) ? candidate : `https://${candidate}`);
      if (url.hostname === 'tiktok.com' || url.hostname.endsWith('.tiktok.com')) return url.href;
    } catch {}
  }
  return null;
}

/* Host yang boleh diteruskan oleh proxy unduhan (mencegah disalahgunakan sebagai open proxy) */
const MEDIA_HOSTS = ['tikwm.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com', 'tiktokv.com', 'tiktokv.us', 'muscdn.com', 'byteoversea.com', 'ibytedtos.com', 'ibyteimg.com', 'pinimg.com'];

export function isAllowedMedia(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && MEDIA_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/* Format respons tikwm / RapidAPI "tiktok-video-no-watermark2". Sesuaikan di sini bila ganti penyedia. */
export function normalize(json) {
  const d = json?.data;
  if (!d || (json.code !== undefined && json.code !== 0)) return null;
  const abs = (u) => (u ? new URL(u, 'https://www.tikwm.com').href : null);
  const images = Array.isArray(d.images) ? d.images.map(abs) : [];
  const result = {
    title: d.title || 'Video TikTok',
    cover: abs(d.cover || d.origin_cover),
    author: d.author?.nickname || d.author?.unique_id || 'Tidak diketahui',
    username: d.author?.unique_id || '',
    hd: images.length ? null : abs(d.hdplay),
    sd: images.length ? null : abs(d.play),
    audio: abs(d.music || d.music_info?.play),
    images,
  };
  return result.hd || result.sd || result.audio || images.length ? result : null;
}
