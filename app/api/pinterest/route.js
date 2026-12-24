import { extractPinUrl, isPinterestHost, originalCandidates, parsePin } from '../../../lib/pinterest';
import { isAllowedMedia } from '../../../lib/tiktok';

export const runtime = 'nodejs';
export const maxDuration = 30;

const AGENT = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36' };
const fail = (error, status) => Response.json({ error }, { status });

/* Redirect (mis. pin.it) diikuti manual agar tetap di domain Pinterest */
async function fetchPage(url) {
  for (let hop = 0; hop < 6; hop++) {
    const target = new URL(url);
    if (target.protocol !== 'https:' || !isPinterestHost(target.hostname)) return null;
    const res = await fetch(url, { redirect: 'manual', cache: 'no-store', headers: AGENT, signal: AbortSignal.timeout(15000) });
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url).href;
      // ".../pin/123/sent/?..." dari link bagikan disederhanakan
      url = url.replace(/(\/pin\/[^/]+)\/sent\/.*$/, '$1/');
      continue;
    }
    return res.ok ? res.text() : null;
  }
  return null;
}

async function exists(url) {
  if (!isAllowedMedia(url)) return false;
  try {
    const res = await fetch(url, { method: 'HEAD', headers: AGENT, signal: AbortSignal.timeout(8000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function firstExisting(urls) {
  for (const url of urls) if (await exists(url)) return url;
  return null;
}

/* POST /api/pinterest  { url } */
export async function POST(request) {
  const body = await request.json().catch(() => null);
  const url = extractPinUrl(body?.url ?? '');
  if (!url) return fail('Link tidak valid. Tempel link pin Pinterest.', 400);

  try {
    const html = await fetchPage(url);
    if (!html) return fail('Pin tidak bisa dibuka. Pastikan pinnya publik.', 404);
    const pin = parsePin(html);
    const video = pin.isVideo ? await firstExisting(pin.videos) : null;
    if (pin.isVideo && !video) return fail('Video pin ini tidak menyediakan file MP4.', 404);
    const image = isAllowedMedia(pin.image) ? pin.image : null;
    if (!video && !image) return fail('Tidak ada foto atau video di link ini.', 404);
    const original = !video && image ? await firstExisting(originalCandidates(image)) : null;
    return Response.json({ title: pin.title, cover: image, video, image: video ? image : original || image });
  } catch {
    return fail('Gagal menghubungi Pinterest. Coba lagi.', 502);
  }
}
