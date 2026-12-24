import { extractTikTokUrl, isAllowedMedia, normalize } from '../../../lib/tiktok';

export const runtime = 'nodejs';
export const maxDuration = 60;

/* =====================================================================
   API_KEY dan API_HOST: isi di .env.local (lihat .env.example).
   Jangan tulis key langsung di file ini.
   Tanpa key, dipakai API publik gratis tikwm.com (ada batas pemakaian).
   ===================================================================== */
const API_KEY = process.env.RAPIDAPI_KEY;
const API_HOST = process.env.RAPIDAPI_HOST || 'tiktok-video-no-watermark2.p.rapidapi.com';

const fail = (error, status) => Response.json({ error }, { status });

/* POST /api/download  { url }  ->  info video */
export async function POST(request) {
  const body = await request.json().catch(() => null);
  const url = extractTikTokUrl(body?.url ?? '');
  if (!url) return fail('Link tidak valid. Tempel link video TikTok.', 400);

  const query = new URLSearchParams({ url, hd: '1' });
  const endpoint = API_KEY ? `https://${API_HOST}/?${query}` : `https://www.tikwm.com/api/?${query}`;
  const headers = API_KEY ? { 'x-rapidapi-key': API_KEY, 'x-rapidapi-host': API_HOST } : { 'user-agent': 'Mozilla/5.0' };

  try {
    const res = await fetch(endpoint, { headers, cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (res.status === 429) return fail('Terlalu banyak permintaan. Coba lagi sebentar.', 429);
    if (!res.ok) return fail(`Layanan unduhan bermasalah (kode ${res.status}).`, 502);
    const info = normalize(await res.json());
    if (!info) return fail('Video tidak ditemukan. Pastikan linknya benar dan videonya publik.', 404);
    return Response.json(info);
  } catch {
    return fail('Gagal menghubungi layanan unduhan. Coba lagi.', 502);
  }
}

/* GET /api/download?url=...&name=...  ->  file diteruskan sebagai unduhan (tanpa masalah CORS) */
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  let target = params.get('url') ?? '';
  const name = (params.get('name') || 'tiktok').replace(/[^\w.-]/g, '_').slice(0, 80);

  try {
    // Redirect diikuti manual agar setiap tujuan ikut diperiksa
    for (let hop = 0; hop < 4; hop++) {
      if (!isAllowedMedia(target)) return fail('Alamat file tidak diizinkan.', 400);
      const res = await fetch(target, { redirect: 'manual', cache: 'no-store', headers: { 'user-agent': 'Mozilla/5.0' } });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        target = new URL(res.headers.get('location'), target).href;
        continue;
      }
      if (!res.ok || !res.body) return fail('File gagal diambil. Cari ulang videonya (link unduhan bisa kedaluwarsa).', 502);
      const headers = {
        'content-type': res.headers.get('content-type') || 'application/octet-stream',
        'content-disposition': `${params.get('inline') ? 'inline' : 'attachment'}; filename="${name}"`,
        'x-content-type-options': 'nosniff',
      };
      const length = res.headers.get('content-length');
      if (length && !res.headers.get('content-encoding')) headers['content-length'] = length;
      return new Response(res.body, { headers });
    }
    return fail('Terlalu banyak pengalihan.', 502);
  } catch {
    return fail('File gagal diambil. Coba lagi.', 502);
  }
}
