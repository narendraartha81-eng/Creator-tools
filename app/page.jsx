'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Crosshair, Download, Eraser, Gamepad2, ImageUp, LayoutGrid, MessageCircle, Pin, Search, Smile, Sparkles, Sun } from 'lucide-react';
import BratTool from '../components/BratTool';
import LobbyTool from '../components/LobbyTool';
import PhotoTool from '../components/PhotoTool';
import TikTokTool from '../components/TikTokTool';
import PinterestTool from '../components/PinterestTool';
import CapCutTool from '../components/CapCutTool';
import ChatTool from '../components/ChatTool';

const TOOLS = [
  { id: 'chat', name: 'Chat iPhone', short: 'Stiker kutipan ala iOS', desc: 'Ketik pesan, jadikan stiker chat bergaya iPhone.', badge: 'Baru', tint: ['#5ff08a', '#0f9d6b'], Icon: MessageCircle, View: ChatTool },
  { id: 'brat', name: 'Brat Stiker WA', short: 'Teks jadi stiker brat', desc: 'Tulis teks, jadikan stiker ala brat yang rata kiri-kanan.', badge: 'WebP', tint: ['#c6f34a', '#3f9d2f'], Icon: Smile, View: BratTool },
  { id: 'ml', name: 'Lobby ML', short: 'Ganti nama & role', desc: 'Ambil gambar lobby dari galeri, ubah nama dan role.', badge: 'PNG', tint: ['#ffd36b', '#d9731a'], Icon: Gamepad2, View: () => <LobbyTool key="ml" game="ml" /> },
  { id: 'ff', name: 'Lobby FF', short: 'Ganti nama pemain', desc: 'Ambil gambar lobby atau karakter dari galeri, ubah namanya.', badge: 'PNG', tint: ['#ff9a6b', '#e0402f'], Icon: Crosshair, View: () => <LobbyTool key="ff" game="ff" /> },
  { id: 'foto', name: 'Foto HD & 4K', short: 'Perbesar + tajamkan', desc: 'Pilih foto dari galeri, unduh versi HD atau 4K.', badge: '4K', tint: ['#71d8ff', '#2867e0'], Icon: ImageUp, View: PhotoTool },
  { id: 'tiktok', name: 'TikTok Downloader', short: 'Video tanpa watermark', desc: 'Tempel link TikTok, unduh video atau MP3.', badge: 'MP4', tint: ['#ff6f9f', '#7a3cf0'], Icon: Download, View: TikTokTool },
  { id: 'pinterest', name: 'Pinterest Downloader', short: 'Foto & video pin', desc: 'Tempel link pin, unduh foto atau videonya.', badge: 'HD', tint: ['#ff7b7b', '#c31f3b'], Icon: Pin, View: PinterestTool },
  { id: 'capcut', name: 'Hapus WM CapCut', short: 'Bersihkan videomu', desc: 'Hapus area watermark dan penutup CapCut di video buatanmu.', badge: 'Video', tint: ['#b79cff', '#5b45d6'], Icon: Eraser, View: CapCutTool },
];

const TABS = [
  { id: '', label: 'Beranda', Icon: LayoutGrid },
  { id: 'chat', label: 'Chat', Icon: MessageCircle },
  { id: 'brat', label: 'Brat', Icon: Smile },
  { id: 'foto', label: 'Foto', Icon: ImageUp },
  { id: 'tiktok', label: 'Unduh', Icon: Download },
];
const DOWNLOADERS = [['tiktok', 'TikTok'], ['pinterest', 'Pinterest']];
const tintStyle = (t) => ({ '--a': t.tint[0], '--b': t.tint[1] });

export default function Page() {
  const [route, setRoute] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const sync = () => setRoute(window.location.hash.slice(1));
    sync();
    window.addEventListener('hashchange', sync);
    try {
      document.documentElement.classList.toggle('light', localStorage.getItem('light') === '1');
    } catch {}
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const go = (id) => {
    window.location.hash = id;
    window.scrollTo(0, 0);
  };
  const toggleTheme = () => {
    const light = document.documentElement.classList.toggle('light');
    try {
      localStorage.setItem('light', light ? '1' : '0');
    } catch {}
  };

  const tool = TOOLS.find((t) => t.id === route);
  const isDownloader = DOWNLOADERS.some(([id]) => id === route);
  const tab = TABS.findIndex((t) => t.id === (isDownloader ? 'tiktok' : tool ? route : ''));
  const list = TOOLS.filter((t) => `${t.name} ${t.short}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>

      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="glass bar mx-auto flex h-16 max-w-5xl items-center gap-3 rounded-full px-2.5">
          <div className="icon-tile !size-11" style={{ '--a': '#9b7bff', '--b': '#2fb8ff' }}>
            <Sparkles size={20} />
          </div>
          <button onClick={() => go('')} className="flex-1 text-left text-lg font-bold">Creator Tools</button>
          <button onClick={toggleTheme} aria-label="Ganti tema" className="btn !size-11 !p-0">
            <Sun size={20} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-4 pb-8">
        {!tool ? (
          <>
            {/* Ganti public/banner.svg dengan gambarmu sendiri bila mau */}
            <div className="glass rounded-[2.2rem] p-2">
              <img src="banner.svg" alt="Creator Tools" className="aspect-[12/5] w-full rounded-[1.8rem] object-cover" />
            </div>
            <label className="glass mt-4 flex h-14 items-center gap-3 rounded-full px-5 text-(--muted)">
              <Search size={20} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari alat" aria-label="Cari alat" className="min-w-0 flex-1 bg-transparent text-(--text) outline-none" />
            </label>
            <h2 className="mt-6 mb-4 flex items-center gap-2.5 px-1 text-lg font-bold">
              <LayoutGrid size={20} /> Semua Tools
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {list.map((t) => (
                <button key={t.id} onClick={() => go(t.id)} className="glass tile">
                  <span className="icon-tile" style={tintStyle(t)}><t.Icon size={22} /></span>
                  <span className="text-sm leading-tight font-bold">{t.name}</span>
                  <span className="text-xs leading-snug text-(--muted)">{t.short}</span>
                  <span className="chip mt-auto">{t.badge}</span>
                </button>
              ))}
            </div>
            {!list.length && <p className="mt-4 text-sm text-(--muted)">Alat tidak ditemukan.</p>}
          </>
        ) : (
          <>
            <button onClick={() => go('')} className="btn mb-4 !px-4 !py-2 text-sm">
              <ArrowLeft size={18} /> Kembali
            </button>
            <div className="mb-5 flex items-center gap-4">
              <span className="icon-tile" style={tintStyle(tool)}><tool.Icon size={22} /></span>
              <div>
                <h1 className="text-2xl leading-tight font-bold">{tool.name}</h1>
                <p className="text-sm text-(--muted)">{tool.desc}</p>
              </div>
            </div>
            {isDownloader && (
              <div className="glass mx-auto mb-4 flex max-w-xl gap-1.5 rounded-full p-1.5">
                {DOWNLOADERS.map(([id, label]) => (
                  <button key={id} aria-pressed={route === id} onClick={() => go(id)} className={`flex-1 rounded-full border py-2.5 text-sm font-semibold ${route === id ? 'border-(--glow) bg-(--on)' : 'border-transparent'}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            <tool.View />
          </>
        )}
      </main>

      <footer className="px-4 pt-4 pb-32 text-center text-sm text-(--muted)">
        Creator Tools versi 2.2 · Gunakan dengan bijak dan hormati hak cipta.
      </footer>

      <nav className="glass tabbar" aria-label="Menu utama">
        <span className="tab-pill" style={{ '--i': Math.max(tab, 0), opacity: tab < 0 ? 0 : 1 }}>
          <span key={tab} />
        </span>
        {TABS.map((t, i) => (
          <button key={t.label} className="tab" aria-current={i === tab ? 'page' : undefined} onClick={() => go(t.id)}>
            <t.Icon size={21} />
            {t.label}
          </button>
        ))}
      </nav>
    </>
  );
}
