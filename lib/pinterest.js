const HOSTS = /^(?:[a-z0-9-]+\.)?pinterest\.(?:com|ca|co\.uk|com\.au|com\.mx|co\.kr|de|fr|es|it|jp|pt|ch|at|cl|nz|ph|se|dk|ie)$/;

export const isPinterestHost = (host) => host === 'pin.it' || HOSTS.test(host);

/* Ambil link pin dari teks "Bagikan" */
export function extractPinUrl(text) {
  for (const candidate of String(text).match(/(https?:\/\/)?[\w.-]*(pin\.it|pinterest\.[a-z.]+)\/[^\s]+/gi) ?? []) {
    try {
      const url = new URL(/^https?:/i.test(candidate) ? candidate : `https://${candidate}`);
      if (isPinterestHost(url.hostname)) {
        url.protocol = 'https:';
        return url.href;
      }
    } catch {}
  }
  return null;
}

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function meta(html, property) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (new RegExp(`(?:property|name)=["']${property}["']`, 'i').test(tag)) {
      const content = tag.match(/content="([^"]*)"|content='([^']*)'/i);
      if (content) return decode(content[1] ?? content[2]);
    }
  }
  return '';
}

/* Membaca halaman pin. Hanya mengambil media milik pin itu, bukan pin terkait. */
export function parsePin(html) {
  const text = html.replace(/\\u002F/gi, '/').replace(/\\\//g, '/');
  const title = meta(html, 'og:title') || 'Pin Pinterest';
  const image = meta(html, 'og:image');
  const videos = [];
  const og = meta(html, 'og:video') || meta(html, 'og:video:secure_url');
  if (/\.mp4(\?|$)/.test(og)) videos.push(og);

  // Thumbnail video dan file videonya berbagi kode yang sama
  const hash = image.match(/\/videos\/thumbnails\/.*\/([0-9a-f]{32})/)?.[1];
  if (hash) {
    const all = text.match(/https:\/\/v\d*\.pinimg\.com\/videos\/[^"'\s\\<>]+?\.(?:mp4|m3u8)/g) ?? [];
    for (const url of all.filter((u) => u.includes(hash))) {
      if (url.endsWith('.mp4')) videos.push(url);
      else videos.push(url.replace('/hls/', '/720p/').replace('.m3u8', '.mp4'));
    }
  }
  return { title, image, videos: [...new Set(videos)], isVideo: !!hash || videos.length > 0 };
}

/* Kandidat gambar ukuran asli */
export function originalCandidates(image) {
  const match = image.match(/^https:\/\/i\.pinimg\.com\/\d+x\/(.+)\.(jpg|jpeg|png|gif|webp)$/i);
  if (!match) return [];
  return [...new Set([match[2], 'jpg', 'png', 'gif', 'webp'])].map((ext) => `https://i.pinimg.com/originals/${match[1]}.${ext}`);
}
