'use client';

import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';

/* Terima @nama, nama, atau tautan profil */
function parseUsername(input) {
  const text = input.trim();
  const name = (text.match(/instagram\.com\/([\w.]+)/i)?.[1] ?? text.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9_.]{1,30}$/.test(name) && !['p', 'reel', 'reels', 'stories', 'explore'].includes(name) ? name : null;
}

/* Kartu profil resmi Instagram (profile embed), dimuat langsung oleh HP pengguna */
function ProfileCard({ username }) {
  const holder = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const url = `https://www.instagram.com/${username}/`;
    const quote = document.createElement('blockquote');
    quote.className = 'instagram-media';
    quote.dataset.instgrmPermalink = `${url}?utm_source=ig_embed`;
    quote.dataset.instgrmVersion = '14';
    quote.style.cssText = 'margin:0 auto;width:100%;max-width:540px;min-width:288px;padding:24px 0;background:#fff;color:#111;border:0';
    const link = quote.appendChild(document.createElement('a'));
    link.href = url;
    link.textContent = 'Memuat kartu Instagram…';
    const node = holder.current;
    node.replaceChildren(quote);
    const process = () => window.instgrm?.Embeds.process();
    if (window.instgrm) process();
    else {
      const script = document.createElement('script');
      script.src = 'https://www.instagram.com/embed.js';
      script.async = true;
      script.onload = process;
      script.onerror = () => {
        script.remove();
        setFailed(true);
      };
      document.body.appendChild(script);
    }
    return () => node.replaceChildren();
  }, [username]);

  return (
    <>
      <div ref={holder} hidden={failed} className="overflow-hidden rounded-xl text-center text-sm" />
      {failed && <p role="alert" className="px-2 text-sm text-(--muted)">Kartu Instagram gagal dimuat. Matikan pemblokir iklan, atau buka langsung di Instagram.</p>}
    </>
  );
}

export default function InstaStalkTool() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState(null);
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const username = parseUsername(input);
    setError(username ? '' : 'Username tidak valid. Contoh: @instagram');
    setSearch(username ? { username, n: (search?.n ?? 0) + 1 } : null);
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <form onSubmit={submit} className="card space-y-3 p-4">
        <label className="block">
          <span className="label">Username Instagram</span>
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="@username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </label>
        <button className="btn btn-primary" disabled={!input.trim()}>
          <Search size={18} />
          Cari akun
        </button>
        {error && <p role="alert" className="text-sm text-(--muted)">{error}</p>}
      </form>

      {search && (
        <div className="card space-y-3 p-2">
          <ProfileCard key={search.n} username={search.username} />
          <p className="px-2 text-xs text-(--muted)">Kartu resmi dari Instagram: pengikut, jumlah postingan, dan foto terbaru. Akun privat atau yang mematikan embed tidak bisa ditampilkan.</p>
          <a className="btn w-full" href={`https://www.instagram.com/${search.username}/`} target="_blank" rel="noreferrer">Buka di Instagram</a>
        </div>
      )}
    </div>
  );
}
