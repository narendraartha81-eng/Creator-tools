'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Crosshair, Download, Eraser, Gamepad2, ImageUp, LayoutGrid, Pin, Search, Smile, Sparkles, Sun } from 'lucide-react';
import BratTool from '../components/BratTool';
import LobbyTool from '../components/LobbyTool';
import PhotoTool from '../components/PhotoTool';
import TikTokTool from '../components/TikTokTool';
import PinterestTool from '../components/PinterestTool';
import CapCutTool from '../components/CapCutTool';

const TOOLS = [
  { id: 'brat', name: 'Brat Stiker WA', short: 'Teks jadi stiker brat', desc: 'Tulis teks, jadikan stiker ala brat yang rata kiri-kanan.', badge: 'WebP', Icon: Smile, View: BratTool },
  { id: 'ml', name: 'Lobby ML', short: 'Ganti nama & role', desc: 'Ambil gambar lobby dari galeri, ubah nama dan role.', badge: 'PNG', Icon: Gamepad2, View: () => <LobbyTool key="ml" game="ml" /> },
  { id: 'ff', name: 'Lobby FF', short: 'Ganti nama pemain', desc: 'Ambil gambar lobby atau karakter dari galeri, ubah namanya.', badge: 'PNG', Icon: Crosshair, View: () => <LobbyTool key="ff" game="ff" /> },
  { id: 'foto', name: 'Foto HD & 4K', short: 'Perbesar + tajamkan', desc: 'Pilih foto dari galeri, unduh versi HD atau 4K.', badge: '4K', Icon: ImageUp, View: PhotoTool },
  { id: 'tiktok', name: 'TikTok Downloader', short: 'Video tanpa watermark', desc: 'Tempel link TikTok, unduh video atau MP3.', badge: 'MP4', Icon: Download, View: TikTokTool },
  { id: 'pinterest', name: 'Pinterest Downloader', short: 'Foto & video pin', desc: 'Tempel link pin, unduh foto atau videonya.', badge: 'HD', Icon: Pin, View: PinterestTool },
  { id: 'capcut', name: 'Hapus WM CapCut', short: 'Bersihkan videomu', desc: 'Hapus area watermark dan penutup CapCut di video buatanmu.', badge: 'Video', Icon: Eraser, View: CapCutTool },
];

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
  const list = TOOLS.filter((t) => `${t.name} ${t.short}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-(--line) bg-(--head) backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <div className="grid size-11 place-items-center rounded-full border-2 border-(--glow) bg-linear-to-br from-violet-600 to-sky-400 text-white">
            <Sparkles size={20} />
          </div>
          <button onClick={() => go('')} className="flex-1 text-left text-xl font-bold">Creator Tools</button>
          <button onClick={toggleTheme} aria-label="Ganti tema" className="grid size-11 place-items-center rounded-2xl border border-(--line) bg-(--card1)">
            <Sun size={20} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-4 pb-10">
        {!tool ? (
          <>
            {/* Ganti public/banner.svg dengan gambarmu sendiri bila mau */}
            <img src="banner.svg" alt="Creator Tools" className="aspect-[12/5] w-full rounded-3xl object-cover" />
            <label className="mt-6 flex h-14 items-center gap-3 rounded-3xl border border-(--line) bg-(--input) px-5 text-(--muted)">
              <Search size={20} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari alat" aria-label="Cari alat" className="min-w-0 flex-1 bg-transparent text-(--text) outline-none" />
            </label>
            <h2 className="mt-6 mb-4 flex items-center gap-2.5 text-lg font-bold">
              <LayoutGrid size={20} /> Semua Tools
            </h2>
            <div className="grid grid-cols-3 gap-3 md:grid-cols-4">
              {list.map(({ id, name, short, badge, Icon }) => (
                <button key={id} onClick={() => go(id)} className="card flex flex-col items-center gap-2.5 px-2 py-4 text-center hover:border-(--glow)">
                  <span className="icon-tile"><Icon size={22} /></span>
                  <span className="text-sm leading-tight font-bold">{name}</span>
                  <span className="text-xs leading-snug text-(--muted)">{short}</span>
                  <span className="mt-auto rounded-full border border-(--line2) bg-(--on) px-3 py-1 text-[11px] font-bold">{badge}</span>
                </button>
              ))}
            </div>
            {!list.length && <p className="mt-4 text-sm text-(--muted)">Alat tidak ditemukan.</p>}
          </>
        ) : (
          <>
            <button onClick={() => go('')} className="mb-5 flex items-center gap-2 text-(--muted)">
              <ArrowLeft size={18} /> Kembali
            </button>
            <div className="mb-5 flex items-center gap-4">
              <span className="icon-tile"><tool.Icon size={22} /></span>
              <div>
                <h1 className="text-2xl leading-tight font-bold">{tool.name}</h1>
                <p className="text-sm text-(--muted)">{tool.desc}</p>
              </div>
            </div>
            <tool.View />
          </>
        )}
      </main>

      <footer className="border-t border-(--line) px-4 py-6 text-center text-sm text-(--muted)">
        Creator Tools versi 2.1 · Gunakan dengan bijak dan hormati hak cipta.
      </footer>
    </>
  );
}
