/* Login admin. Akunnya dibaca dari Environment Variables di Vercel (ADMIN_EMAIL, ADMIN_PASSWORD)
   supaya tidak pernah tersimpan di kode atau di GitHub. */
import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

export const dynamic = 'force-dynamic';

const COOKIE = 'relic_admin';
const AGE = 60 * 60 * 24 * 30; /* 30 hari */
const failed = new Map(); /* penahan tebak-tebakan, per server */

const derive = (password, email) => scryptSync(password, `relic:${email}`, 32);
function account() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  return email && password ? { email, key: derive(password, email) } : null;
}
const sign = (exp, key) => createHmac('sha256', key).update(`admin.${exp}`).digest('base64url');
const same = (a, b) => a.length === b.length && timingSafeEqual(a, b);

function signedIn(request, admin) {
  const found = (request.headers.get('cookie') || '').match(/(?:^|;\s*)relic_admin=(\d+)\.([\w-]+)/);
  if (!admin || !found || Number(found[1]) < Date.now()) return false;
  return same(Buffer.from(found[2]), Buffer.from(sign(found[1], admin.key)));
}

function reply(body, status = 200, cookie) {
  const headers = { 'Cache-Control': 'no-store' };
  if (cookie !== undefined) headers['Set-Cookie'] = `${COOKIE}=${cookie.value}; Path=/; Max-Age=${cookie.age}; HttpOnly; SameSite=Lax; Secure`;
  return Response.json(body, { status, headers });
}

export async function GET(request) {
  const admin = account();
  return reply({ ready: Boolean(admin), admin: signedIn(request, admin) });
}

export async function POST(request) {
  const admin = account();
  if (!admin) return reply({ error: 'Akun admin belum diatur di Vercel.' }, 503);
  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const record = failed.get(ip) || { count: 0, until: 0 };
  if (record.until > Date.now()) return reply({ error: 'Terlalu banyak percobaan. Coba lagi 5 menit lagi.' }, 429);
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 200);
  const password = String(body?.password ?? '').slice(0, 200);
  const passwordOk = same(derive(password, admin.email), admin.key);
  if (!passwordOk || email !== admin.email) {
    record.count += 1;
    if (record.count >= 5) Object.assign(record, { count: 0, until: Date.now() + 5 * 60 * 1000 });
    failed.set(ip, record);
    await new Promise((r) => setTimeout(r, 600));
    return reply({ error: 'Email atau password salah.' }, 401);
  }
  failed.delete(ip);
  const exp = Date.now() + AGE * 1000;
  return reply({ ready: true, admin: true }, 200, { value: `${exp}.${sign(exp, admin.key)}`, age: AGE });
}

export async function DELETE() {
  return reply({ admin: false }, 200, { value: '', age: 0 });
}
