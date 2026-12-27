/* Data publik profil TikTok (yang memang tampil di halaman profilnya) */
export function parseUsername(input) {
  const text = String(input ?? '').trim();
  const name = (text.match(/tiktok\.com\/@([\w.]+)/i)?.[1] ?? text.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9_.]{2,24}$/.test(name) ? name : null;
}

/* Akun sangat besar kadang membuat angka suka meluap jadi negatif */
const count = (v) => {
  const n = Number(v) || 0;
  return n < 0 ? n + 2 ** 32 : n;
};

/* Format respons tikwm /api/user/info */
export function normalizeProfile(json) {
  const user = json?.data?.user;
  const stats = json?.data?.stats;
  if (json?.code !== 0 || !user?.uniqueId || !stats) return null;
  const avatar = user.avatarMedium || user.avatarThumb;
  return {
    username: user.uniqueId,
    name: user.nickname || user.uniqueId,
    avatar: avatar ? new URL(avatar, 'https://www.tikwm.com').href : null,
    bio: user.signature || '',
    verified: Boolean(user.verified),
    private: Boolean(user.privateAccount),
    following: count(stats.followingCount),
    followers: count(stats.followerCount),
    likes: count(stats.heartCount ?? stats.heart),
    videos: count(stats.videoCount),
  };
}
