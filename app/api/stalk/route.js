import { normalizeProfile, parseUsername } from '../../../lib/tiktokprofile';

export const runtime = 'nodejs';
export const maxDuration = 30;

const fail = (error, status) => Response.json({ error }, { status });

/* GET /api/stalk?u=nama  ->  data publik profil. Pencarian tidak disimpan. */
export async function GET(request) {
  const username = parseUsername(new URL(request.url).searchParams.get('u'));
  if (!username) return fail('Username tidak valid. Contoh: @tiktok', 400);

  try {
    const res = await fetch(`https://www.tikwm.com/api/user/info?${new URLSearchParams({ unique_id: username })}`, {
      headers: { 'user-agent': 'Mozilla/5.0' },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    if (res.status === 429) return fail('Terlalu banyak permintaan. Coba lagi sebentar.', 429);
    if (!res.ok) return fail(`Layanan pencarian bermasalah (kode ${res.status}).`, 502);
    const json = await res.json();
    if (/limit/i.test(json?.msg ?? '')) return fail('Terlalu cepat. Tunggu beberapa detik lalu coba lagi.', 429);
    const profile = normalizeProfile(json);
    if (!profile) return fail('Akun tidak ditemukan. Cek lagi ejaan username-nya.', 404);
    return Response.json(profile);
  } catch {
    return fail('Gagal menghubungi layanan pencarian. Coba lagi.', 502);
  }
}
