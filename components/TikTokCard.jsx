'use client';

import { useEffect, useRef, useState } from 'react';

/* Kartu profil resmi TikTok (Creator Profile Embed), dimuat langsung oleh HP pengguna */
export default function TikTokCard({ username }) {
  const holder = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const quote = document.createElement('blockquote');
    quote.className = 'tiktok-embed';
    quote.setAttribute('cite', `https://www.tiktok.com/@${username}`);
    quote.dataset.uniqueId = username;
    quote.dataset.embedType = 'creator';
    quote.style.cssText = 'max-width:100%;min-width:288px;margin:0 auto';
    quote.appendChild(document.createElement('section')).textContent = 'Memuat kartu TikTok…';
    /* skrip dipasang ulang tiap pencarian supaya kartu baru ikut diproses */
    const script = document.createElement('script');
    script.src = 'https://www.tiktok.com/embed.js';
    script.async = true;
    script.onerror = () => setFailed(true);
    const node = holder.current;
    node.replaceChildren(quote, script);
    return () => node.replaceChildren();
  }, [username]);

  return (
    <>
      <div ref={holder} hidden={failed} className="overflow-hidden text-center text-sm" />
      {failed && <p role="alert" className="px-2 text-sm text-(--muted)">Kartu TikTok gagal dimuat. Matikan pemblokir iklan, atau buka langsung di TikTok.</p>}
    </>
  );
}
