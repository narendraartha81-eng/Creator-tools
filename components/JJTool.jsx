'use client';

import { useEffect, useRef, useState } from 'react';
import { renderJJ, placeholder, W, H, THUMB } from '../lib/jj';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, Slider, ToolLayout } from './ui';

const titleCase = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase().replace(/(^| )(\S)/g, (_, a, b) => a + b.toUpperCase());

export default function JJTool() {
  const canvas = useRef(null);
  const [o, setO] = useState({
    image: null, back: null, title: 'SEBERAPA PEAK\nLAGU INI?', caption: '', channel: 'Relic',
    views: '344 rb', age: '4 bln lalu', handle: '', position: 'top', shift: 50,
    arrow: { on: true, x: 0.8, y: 0.76, flip: false },
  });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));
  const input = (key) => (e) => set(key)(e.target.value);
  const setArrow = (patch) => setO((v) => ({ ...v, arrow: { ...v.arrow, ...patch } }));

  useEffect(() => {
    setO((v) => ({ ...v, image: v.image || placeholder() }));
    const fonts = Promise.all(['400 37px Roboto', '900 70px Roboto'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (o.image) renderJJ(canvas.current, { ...o, caption: o.caption.trim() || titleCase(o.title) });
  }, [o, ready]);

  const pick = (key) => async (file) => {
    try {
      setMessage('');
      set(key)(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  /* Ketuk gambar untuk memindahkan panah */
  const place = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (((e.clientY - r.top) / r.height) * H - THUMB.y) / THUMB.h;
    if (o.arrow.on && y >= 0 && y <= 1) setArrow({ x, y });
  };

  const thumbOnly = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = THUMB.h;
    c.getContext('2d').drawImage(canvas.current, 0, THUMB.y, W, THUMB.h, 0, 0, W, THUMB.h);
    return c;
  };
  const download = async (source, name) => saveBlob(await toBlob(source), name);
  const share = async () => {
    setMessage('');
    try {
      const file = new File([await toBlob(canvas.current)], 'bahan-jj.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };

  const field = (label, key, props) => (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <input className="input" value={o[key]} onChange={input(key)} {...props} />
    </label>
  );

  return (
    <ToolLayout
      form={
        <>
          <FileButton primary onFile={pick('image')}>Pilih gambar thumbnail</FileButton>
          <FileButton onFile={pick('back')}>Gambar latar buram (opsional)</FileButton>
          <label className="block">
            <span className="label">Teks besar</span>
            <textarea className="input min-h-20" maxLength={90} value={o.title} onChange={input('title')} />
          </label>
          <Segmented label="Posisi teks" value={o.position} onChange={set('position')} options={[['top', 'Atas'], ['middle', 'Tengah'], ['bottom', 'Bawah']]} />
          {field('Judul di bawah (kosong = ikut teks besar)', 'caption', { maxLength: 90 })}
          <div className="grid grid-cols-2 gap-3">
            {field('Nama channel', 'channel', { maxLength: 24 })}
            {field('Username TikTok', 'handle', { maxLength: 24, placeholder: 'opsional' })}
            {field('Tayangan', 'views', { maxLength: 10 })}
            {field('Waktu', 'age', { maxLength: 16 })}
          </div>
          <Slider label="Geser gambar" value={o.shift} min={0} max={100} onChange={set('shift')} />
          <Segmented label="Panah merah" value={o.arrow.on ? (o.arrow.flip ? 'right' : 'left') : 'off'} onChange={(v) => setArrow({ on: v !== 'off', flip: v === 'right' })} options={[['left', 'Ke kiri'], ['right', 'Ke kanan'], ['off', 'Tanpa']]} />
          <button className="btn btn-primary" onClick={() => download(canvas.current, 'bahan-jj.png')}>Download 9:16 untuk JJ</button>
          <button className="btn w-full" onClick={() => download(thumbOnly(), 'thumbnail.png')}>Download thumbnail saja</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
        </>
      }
      preview={
        <>
          <canvas ref={canvas} width={W} height={H} onClick={place} className="mx-auto block h-auto w-full max-w-[360px] rounded-xl" />
          <p className="mt-2 text-center text-xs text-(--muted)">Ketuk thumbnail untuk memindahkan panah.</p>
        </>
      }
    />
  );
}
