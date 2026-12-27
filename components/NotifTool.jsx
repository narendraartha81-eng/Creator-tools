'use client';

import { useEffect, useRef, useState } from 'react';
import { renderNotif, W, H } from '../lib/notif';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, ToolLayout } from './ui';

export default function NotifTool() {
  const canvas = useRef(null);
  const [o, setO] = useState({ clock: '06:03', name: 'Nama Kontak', text: 'Halo, lagi apa?', when: 'now', wallpaper: null });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));

  useEffect(() => {
    const fonts = Promise.all(['700 290px Inter', '600 42px Inter', '400 42px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderNotif(canvas.current, o);
  }, [o, ready]);

  const pick = async (file) => {
    try {
      setMessage('');
      set('wallpaper')(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  const download = async () => saveBlob(await toBlob(canvas.current), 'notif-relic.png');
  const share = async () => {
    try {
      const file = new File([await toBlob(canvas.current)], 'notif-relic.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };
  const field = (label, key, max) => (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <input className="input" maxLength={max} value={o[key]} onChange={(e) => set(key)(e.target.value)} />
    </label>
  );

  return (
    <ToolLayout
      form={
        <>
          <div className="grid grid-cols-2 gap-3">
            {field('Jam', 'clock', 5)}
            {field('Waktu notif', 'when', 10)}
          </div>
          {field('Nama kontak', 'name', 28)}
          <label className="block">
            <span className="label">Isi pesan</span>
            <textarea className="input min-h-24" maxLength={160} value={o.text} onChange={(e) => set('text')(e.target.value)} />
          </label>
          <FileButton onFile={pick}>Wallpaper dari galeri (opsional)</FileButton>
          {o.wallpaper && <button className="btn w-full" onClick={() => set('wallpaper')(null)}>Hapus wallpaper</button>}
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
          <p className="text-xs text-(--muted)">Untuk konten hiburan. Ada penanda “simulasi” kecil di pojok kanan bawah.</p>
        </>
      }
      preview={<canvas ref={canvas} width={W} height={H} className="mx-auto block h-auto w-full max-w-[360px] rounded-xl" />}
    />
  );
}
