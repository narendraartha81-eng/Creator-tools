'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, Download, Eraser, Gamepad2, ImageUp, LayoutGrid, MessageCircle, Moon, Pin, Play, Search, Smile, Sun } from 'lucide-react';
import BratTool from '../components/BratTool';
import CapCutTool from '../components/CapCutTool';
import ChatTool from '../components/ChatTool';
import JJTool from '../components/JJTool';
import LobbyTool from '../components/LobbyTool';
import PhotoTool from '../components/PhotoTool';
import PinterestTool from '../components/PinterestTool';
import Splash from '../components/Splash';
import TikTokTool from '../components/TikTokTool';
import { Segmented } from '../components/ui';

const GROUPS = ['Stiker dan foto', 'Game', 'Video dan unduhan'];
const TOOLS = [
  { id: 'jj', group: 0, name: 'Thumbnail JJ', short: 'Bahan JJ ala “Seberapa Peak?”', desc: 'Pilih gambar, ganti teksnya, jadikan bahan JJ.', Icon: Play, View: JJTool },
  { id: 'chat', group: 0, name: 'Chat iPhone', short: 'Stiker kutipan bergaya iOS', desc: 'Ketik pesan, jadikan stiker chat bergaya iPhone.', Icon: MessageCircle, View: ChatTool },
  { id: 'brat', group: 0, name: 'Brat Stiker', short: 'Teks jadi stiker WhatsApp', desc: 'Tulis teks, jadikan stiker ala brat.', Icon: Smile, View: BratTool },
  { id: 'foto', group: 0, name: 'Foto HD dan 4K', short: 'Perbesar dan tajamkan foto', desc: 'Pilih foto, unduh versi HD atau 4K.', Icon: ImageUp, View: PhotoTool },
  { id: 'ml', group: 1, name: 'Lobby ML', short: 'Ganti nama dan role', desc: 'Ambil gambar lobby dari galeri, ubah nama dan role.', Icon: Gamepad2, View: () => <LobbyTool key="ml" game="ml" /> },
  { id: 'ff', group: 1, name: 'Lobby FF', short: 'Ganti nama pemain', desc: 'Ambil gambar lobby atau karakter, ubah namanya.', Icon: Crosshair, View: () => <LobbyTool key="ff" game="ff" /> },
  { id: 'tiktok', group: 2, name: 'TikTok', short: 'Video tanpa watermark, MP3', desc: 'Tempel link TikTok, unduh video atau MP3.', Icon: Download, View: TikTokTool },
  { id: 'pinterest', group: 2, name: 'Pinterest', short: 'Foto dan video pin', desc: 'Tempel link pin, unduh foto atau videonya.', Icon: Pin, View: PinterestTool },
  { id: 'capcut', group: 2, name: 'Watermark CapCut', short: 'Bersihkan videomu sendiri', desc: 'Hapus watermark dan penutup CapCut di video buatanmu.', Icon: Eraser, View: CapCutTool },
];
const TABS = [
  { id: '', label: 'Beranda', Icon: LayoutGrid },
  { id: 'chat', label: 'Chat', Icon: MessageCircle },
  { id: 'brat', label: 'Brat', Icon: Smile },
  { id: 'foto', label: 'Foto', Icon: ImageUp },
  { id: 'tiktok', label: 'Unduh', Icon: Download },
];
const DOWNLOADERS = [['tiktok', 'TikTok'], ['pinterest', 'Pinterest']];

export default function Page() {
  const [route, setRoute] = useState('');
  const [query, setQuery] = useState('');
  const [light, setLight] = useState(false);
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    const sync = () => setRoute(window.location.hash.slice(1));
    sync();
    window.addEventListener('hashchange', sync);
    try {
      const saved = localStorage.getItem('light') === '1';
      document.documentElement.classList.toggle('light', saved);
      setLight(saved);
    } catch {}
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const go = (id) => {
    window.location.hash = id;
    window.scrollTo(0, 0);
  };
  const toggleTheme = () => {
    const next = document.documentElement.classList.toggle('light');
    setLight(next);
    try {
      localStorage.setItem('light', next ? '1' : '0');
    } catch {}
  };

  const tool = TOOLS.find((t) => t.id === route);
  const isDownloader = DOWNLOADERS.some(([id]) => id === route);
  const tab = TABS.findIndex((t) => t.id === (isDownloader ? 'tiktok' : tool ? route : ''));
  const list = TOOLS.filter((t) => `${t.name} ${t.short}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      {intro && <Splash name="Relic" onDone={() => setIntro(false)} />}
      {tool && (
        <header className="navbar">
          <div className="mx-auto grid h-16 max-w-5xl grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2 px-4">
            <button onClick={() => go('')} aria-label="Kembali" className="glass glass-button">
              <ChevronLeft size={22} />
            </button>
            <h1 className="truncate text-center text-base font-bold">{tool.name}</h1>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-5xl px-4">
        {!tool ? (
          <>
            <div className="flex items-start justify-between gap-4 pt-8 pb-5">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">
                  <span data-brand className="inline-block [font-kerning:none]" style={{ visibility: intro ? 'hidden' : undefined }}>Relic</span>
                </h1>
                <p className={`text-[13px] text-(--muted) transition-opacity duration-300 ${intro ? 'opacity-0' : ''}`}>Developer: Naren</p>
              </div>
              <button onClick={toggleTheme} aria-label="Ganti tema" className="glass glass-button flex-none">
                {light ? <Moon size={20} /> : <Sun size={20} />}
              </button>
            </div>
            <label className="flex h-11 items-center gap-2.5 rounded-full bg-(--fill) px-4 text-(--muted) focus-within:outline-2 focus-within:outline-(--accent)">
              <Search size={18} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari alat" aria-label="Cari alat" className="min-w-0 flex-1 bg-transparent text-(--text) outline-none" />
            </label>
            <div className="mt-6 grid gap-6 md:grid-cols-3 md:items-start">
              {GROUPS.map((title, g) => {
                const rows = list.filter((t) => t.group === g);
                if (!rows.length) return null;
                return (
                  <section key={title}>
                    <h2 className="mb-2 px-4 text-sm font-semibold text-(--muted)">{title}</h2>
                    <div className="group">
                      {rows.map((t) => (
                        <button key={t.id} onClick={() => go(t.id)} className="row">
                          <span className="row-icon"><t.Icon size={19} /></span>
                          <span className="row-body">
                            <span className="min-w-0 flex-1">
                              <span className="block text-[15px] font-semibold">{t.name}</span>
                              <span className="block text-[13px] text-(--muted)">{t.short}</span>
                            </span>
                            <ChevronRight size={18} className="flex-none text-(--muted)" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
            {!list.length && <p className="mt-6 text-center text-sm text-(--muted)">Tidak ada alat bernama “{query.trim()}”.</p>}
          </>
        ) : (
          <div className="pt-4">
            <p className="mb-4 text-center text-sm text-(--muted)">{tool.desc}</p>
            {isDownloader && (
              <div className="mx-auto mb-4 max-w-xl">
                <Segmented value={route} onChange={go} options={DOWNLOADERS} />
              </div>
            )}
            <tool.View />
          </div>
        )}
      </main>

      <footer className="px-4 pt-10 pb-32 text-center text-xs text-(--muted)">
        Relic versi 2.5, developer Naren. Pakai dengan bijak dan hormati hak cipta.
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
