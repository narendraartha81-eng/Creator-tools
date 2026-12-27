'use client';

import { useState } from 'react';
import { BadgeCheck, LoaderCircle, Lock, Search } from 'lucide-react';

const short = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('id-ID');

export default function StalkTool() {
  const [input, setInput] = useState('');
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const search = async (e) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    setBusy(true);
    setError('');
    setProfile(null);
    try {
      const res = await fetch(`/api/stalk?u=${encodeURIComponent(input.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setProfile(json);
    } catch (err) {
      setError(err.message || 'Gagal mencari akun. Coba lagi.');
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <form onSubmit={search} className="card space-y-3 p-4">
        <label className="block">
          <span className="label">Username TikTok</span>
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="@username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </label>
        <button className="btn btn-primary" disabled={busy || !input.trim()}>
          {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Search size={18} />}
          {busy ? 'Mencari' : 'Cari akun'}
        </button>
        {error && <p role="alert" className="text-sm text-(--muted)">{error}</p>}
      </form>

      {profile && (
        <article className="card fade-up p-5 text-center">
          {profile.avatar && (
            <img src={`/api/download?${new URLSearchParams({ url: profile.avatar, name: 'avatar.jpg', inline: '1' })}`} alt={`Foto profil ${profile.name}`} className="mx-auto h-24 w-24 rounded-full bg-(--fill) object-cover" />
          )}
          <h2 className="mt-3 flex items-center justify-center gap-1.5 text-lg font-bold">
            <span className="min-w-0 break-words">{profile.name}</span>
            {profile.verified && <BadgeCheck size={18} className="flex-none text-(--accent)" aria-label="Terverifikasi" />}
          </h2>
          <p className="flex items-center justify-center gap-1.5 text-sm text-(--muted)">
            @{profile.username}
            {profile.private && <Lock size={14} aria-label="Akun privat" />}
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {[['Mengikuti', profile.following], ['Pengikut', profile.followers], ['Suka', profile.likes]].map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-col rounded-2xl bg-(--fill) px-1 py-3">
                <dt className="order-2 text-xs text-(--muted)">{label}</dt>
                <dd className="order-1 text-xl font-extrabold">{short.format(value)}</dd>
                <dd className="order-3 text-[11px] text-(--muted)">{full.format(value)}</dd>
              </div>
            ))}
          </dl>
          {profile.bio && <p className="mt-4 text-sm break-words whitespace-pre-line">{profile.bio}</p>}
          <p className="mt-2 text-xs text-(--muted)">{full.format(profile.videos)} video</p>
          <a className="btn mt-4 w-full" href={`https://www.tiktok.com/@${encodeURIComponent(profile.username)}`} target="_blank" rel="noreferrer">Buka di TikTok</a>
        </article>
      )}
    </div>
  );
}
