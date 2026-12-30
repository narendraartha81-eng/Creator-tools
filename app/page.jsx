'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AtSign, UserRound, Swords, Users, Crosshair, Type, Bell, ChevronLeft, ChevronRight, CircleHelp, Download, Eraser, ImageUp, LayoutGrid, MessageCircle, MessagesSquare, Moon, Music, Pin, Search, Smile, Sun, UserSearch } from 'lucide-react';
import BratTool from '../components/BratTool';
import CapCutTool from '../components/CapCutTool';
import ChatTool from '../components/ChatTool';
import InstaStalkTool from '../components/InstaStalkTool';
import Mp3Tool from '../components/Mp3Tool';
import NoteChatTool from '../components/NoteChatTool';
import NotifTool from '../components/NotifTool';
import PhotoTool from '../components/PhotoTool';
import PinterestTool from '../components/PinterestTool';
import QuestionTool from '../components/QuestionTool';
import Splash from '../components/Splash';
import StalkTool from '../components/StalkTool';
import LoginTool from '../components/LoginTool';
import EraseTool from '../components/EraseTool';
import { GrungeTool, LobbyFFTool, MlTool } from '../components/TextTools';
import LobbyMLTool from '../components/LobbyMLTool';
import TikTokTool from '../components/TikTokTool';
import { Segmented } from '../components/ui';

const GROUPS = ['Lobby dan teks', 'Stiker dan foto', 'Video dan unduhan'];
const TOOLS = [
  { id: 'lobbyml', group: 0, name: 'Lobby ML', short: '3 lobby, nama dan foto diganti', desc: 'Ganti nama dan foto profil, lalu download.', Icon: Users, View: LobbyMLTool },
  { id: 'ml', group: 0, name: 'Gameplay ML', short: 'Pilih hero, isi nama', desc: 'Pilih hero, ketik nama, lalu download.', Icon: Swords, View: MlTool },
  { id: 'ff', group: 0, name: 'Lobby FF', short: '6 lobby, nama bisa diganti', desc: 'Pilih lobby, ketik nama, lalu download.', Icon: Crosshair, View: LobbyFFTool },
  { id: 'grunge', group: 0, name: 'Teks Grunge', short: 'Huruf hitam kasar, latar putih', desc: 'Ketik kata-katamu per baris.', Icon: Type, View: GrungeTool },
  { id: 'catatan', group: 1, name: 'Chat TikTok', short: 'Balasan catatan ala JJ, 2 versi', desc: 'Ganti foto profil, teks, dan balasannya.', Icon: MessagesSquare, View: NoteChatTool },
  { id: 'tanya', group: 1, name: 'Kartu Pertanyaan', short: 'Kotak soalan di atas fotomu', desc: 'Pilih foto, tulis teksnya, geser kotaknya.', Icon: CircleHelp, View: QuestionTool },
  { id: 'chat', group: 1, name: 'Chat iPhone', short: 'Menu tekan lama bergaya iPhone', desc: 'Ketik pesan, jadi tampilan tekan lama.', Icon: MessageCircle, View: ChatTool },
  { id: 'notif', group: 1, name: 'Notif Layar Kunci', short: 'Meme notif chat, bisa diedit', desc: 'Atur jam, nama, dan pesannya.', Icon: Bell, View: NotifTool },
  { id: 'brat', group: 1, name: 'Brat Stiker', short: 'Teks jadi stiker WhatsApp', desc: 'Tulis teks, jadikan stiker ala brat.', Icon: Smile, View: BratTool },
  { id: 'foto', group: 1, name: 'Foto HD dan 4K', short: 'Perbesar dan tajamkan foto', desc: 'Pilih foto, unduh versi HD atau 4K.', Icon: ImageUp, View: PhotoTool },
  { id: 'hapuswm', group: 1, name: 'Hapus WM Foto', short: 'Hapus tulisan watermark di foto', desc: 'Pilih foto, kotaki watermarknya.', Icon: Eraser, View: EraseTool },
  { id: 'igstalk', group: 2, name: 'Instagram Stalker', short: 'Lihat pengikut dan postingan', desc: 'Ketik username, lihat profil publiknya.', Icon: AtSign, View: InstaStalkTool },
  { id: 'stalk', group: 2, name: 'TikTok Stalker', short: 'Cek pengikut, mengikuti, dan suka', desc: 'Ketik username, lihat data publik akunnya.', Icon: UserSearch, View: StalkTool },
  { id: 'tiktok', group: 2, name: 'TikTok', short: 'Video tanpa watermark, MP3', desc: 'Tempel link TikTok, unduh video atau MP3.', Icon: Download, View: TikTokTool },
  { id: 'pinterest', group: 2, name: 'Pinterest', short: 'Foto dan video pin', desc: 'Tempel link pin, unduh foto atau videonya.', Icon: Pin, View: PinterestTool },
  { id: 'mp3', group: 2, name: 'MP4 ke MP3', short: 'Ambil suara dari video', desc: 'Pilih video, unduh suaranya sebagai MP3.', Icon: Music, View: Mp3Tool },
  { id: 'capcut', group: 2, name: 'Watermark CapCut', short: 'Bersihkan videomu sendiri', desc: 'Hapus watermark dan penutup CapCut di video buatanmu.', Icon: Eraser, View: CapCutTool },
];
/* halaman login, dibuka dari tombol di kanan atas (tidak masuk daftar alat) */
const LOGIN = { id: 'masuk', name: 'Login admin', desc: 'Khusus pengelola Relic.', View: LoginTool };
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
  const [shown, setShown] = useState(false);
  const [drag, setDrag] = useState(null); // posisi gelembung menu saat digeser
  const press = useRef(null);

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
  const toggleTheme = (event) => {
    const apply = () => {
      const next = document.documentElement.classList.toggle('light');
      flushSync(() => setLight(next));
      try {
        localStorage.setItem('light', next ? '1' : '0');
      } catch {}
    };
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
    /* Tema baru menyebar melingkar dari tombol */
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document
      .startViewTransition(apply)
      .ready.then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' }
        )
      )
      .catch(() => {});
  };

  /* konten naik pelan setelah animasi pembuka */
  const enter = shown ? 'fade-up' : 'fade-wait';
  const tool = route === LOGIN.id ? LOGIN : TOOLS.find((t) => t.id === route);
  const isDownloader = DOWNLOADERS.some(([id]) => id === route);
  const tab = TABS.findIndex((t) => t.id === (isDownloader ? 'tiktok' : tool ? route : ''));
  const active = drag === null ? tab : Math.round(drag);

  /* Geser gelembung menu bawah dengan jari, lepas untuk pindah halaman */
  const indexAt = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.min(Math.max((e.clientX - box.left - 5) / ((box.width - 10) / TABS.length) - 0.5, 0), TABS.length - 1);
  };
  const pressTab = (e) => {
    press.current = { x: e.clientX, moved: false };
  };
  const slideTab = (e) => {
    if (!press.current) return;
    if (!press.current.moved) {
      if (Math.abs(e.clientX - press.current.x) < 6) return;
      press.current.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDrag(indexAt(e));
  };
  const releaseTab = (e) => {
    if (press.current?.moved) go(TABS[Math.round(indexAt(e))].id);
    press.current = null;
    setDrag(null);
  };
  const cancelTab = () => {
    press.current = null;
    setDrag(null);
  };

  const list = TOOLS.filter((t) => `${t.name} ${t.short}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      {intro && <Splash name="Relic" onLeave={() => setShown(true)} onDone={() => { setIntro(false); setShown(true); }} />}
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
              <div className="flex flex-none gap-2">
                <button onClick={() => go(LOGIN.id)} aria-label="Login admin" className="glass glass-button flex-none">
                  <UserRound size={20} />
                </button>
                <button onClick={toggleTheme} aria-label="Ganti tema" className="glass glass-button flex-none">
                  <span key={String(light)} className="theme-icon">{light ? <Moon size={20} /> : <Sun size={20} />}</span>
                </button>
              </div>
            </div>
            <label className={`${enter} flex h-11 items-center gap-2.5 rounded-full bg-(--fill) px-4 text-(--muted) focus-within:outline-2 focus-within:outline-(--accent)`}>
              <Search size={18} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari alat" aria-label="Cari alat" className="min-w-0 flex-1 bg-transparent text-(--text) outline-none" />
            </label>
            <div className="mt-6 grid gap-6 md:grid-cols-3 md:items-start">
              {GROUPS.map((title, g) => {
                const rows = list.filter((t) => t.group === g);
                if (!rows.length) return null;
                return (
                  <section key={title} className={enter} style={{ '--d': g + 1 }}>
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
          <div key={route} className="pt-4">
            <p className={`${enter} mb-4 text-center text-sm text-(--muted)`}>{tool.desc}</p>
            {isDownloader && (
              <div className="mx-auto mb-4 max-w-xl">
                <Segmented value={route} onChange={go} options={DOWNLOADERS} />
              </div>
            )}
            <div className={enter} style={{ '--d': 1 }}>
              <tool.View />
            </div>
          </div>
        )}
      </main>

      <footer className="px-4 pt-10 pb-32 text-center text-xs text-(--muted)">
        Relic versi 2.21, developer Naren. Pakai dengan bijak dan hormati hak cipta.
      </footer>

      <nav className={`glass tabbar ${drag === null ? '' : 'is-dragging'}`} aria-label="Menu utama" onPointerDown={pressTab} onPointerMove={slideTab} onPointerUp={releaseTab} onPointerCancel={cancelTab}>
        <span className="tab-pill" style={{ '--i': drag ?? Math.max(tab, 0), opacity: active < 0 ? 0 : 1 }}>
          <span key={tab} />
        </span>
        {TABS.map((t, i) => (
          <button key={t.label} className="tab" aria-current={i === tab ? 'page' : undefined} data-on={i === active ? '' : undefined} onClick={() => go(t.id)}>
            <t.Icon size={21} />
            {t.label}
          </button>
        ))}
      </nav>
    </>
  );
}
