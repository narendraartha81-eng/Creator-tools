'use client';

import { useEffect, useRef, useState } from 'react';
import { renderStreak, W, H } from '../lib/streak';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, ToolLayout } from './ui';

const COLORS = [['#a855f7', 'Ungu'], ['#f97316', 'Oranye'], ['#ef4444', 'Merah'], ['#ec4899', 'Pink'], ['#2563eb', 'Biru'], ['#16a34a', 'Hijau']];

export default function StreakTool() {
  const canvas = useRef(null);
  const [o, setO] = useState({ color: '#a855f7', headline: 'Streak kita makin panjang', name: 'nama', days: '1000', messages: '72k', friend: '1093', left: null, right: null });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));

  useEffect(() => {
    const fonts = Promise.all(['700 320px Inter', '600 54px Inter', '500 38px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderStreak(canvas.current, o);
  }, [o, ready]);

  const pick = (key) => async (file) => {
    try {
      setMessage('');
      set(key)(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  const download = async () => saveBlob(await toBlob(canvas.current), 'kartu-streak.png');
  const share = async () => {
    try {
      const file = new File([await toBlob(canvas.current)], 'kartu-streak.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };
  const field = (label, key, max, mode) => (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <input className="input" maxLength={max} inputMode={mode} value={o[key]} onChange={(e) => set(key)(e.target.value)} />
    </label>
  );

  return (
    <ToolLayout
      form={
        <>
          <div>
            <span className="label">Warna api</span>
            <div className="flex flex-wrap items-center gap-2.5">
              {COLORS.map(([color, name]) => (
                <button key={color} type="button" aria-label={name} aria-pressed={o.color === color} onClick={() => set('color')(color)} className="h-9 w-9 rounded-full aria-pressed:outline-3 aria-pressed:outline-offset-2 aria-pressed:outline-(--text)" style={{ background: color }} />
              ))}
              <input type="color" aria-label="Warna lain" value={o.color} onChange={(e) => set('color')(e.target.value)} className="h-9 w-12 rounded-lg bg-transparent" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FileButton onFile={pick('left')}>Foto kiri</FileButton>
            <FileButton onFile={pick('right')}>Foto kanan</FileButton>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field('Jumlah hari', 'days', 7, 'numeric')}
            {field('Nama', 'name', 20)}
            {field('Pesan terkirim', 'messages', 8)}
            {field('Hari berteman', 'friend', 8)}
          </div>
          {field('Judul', 'headline', 40)}
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
        </>
      }
      preview={<canvas ref={canvas} width={W} height={H} className="mx-auto block h-auto w-full max-w-[360px] rounded-xl" />}
    />
  );
}
