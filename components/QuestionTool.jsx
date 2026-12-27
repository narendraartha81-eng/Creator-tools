'use client';

import { useEffect, useRef, useState } from 'react';
import { renderQuestion } from '../lib/question';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Slider, ToolLayout } from './ui';

const clamp = (v) => Math.min(Math.max(v, 0), 1);

export default function QuestionTool() {
  const canvas = useRef(null);
  const stage = useRef(null);
  const drag = useRef(null);
  const [o, setO] = useState({ photo: null, title: 'Soalan', text: 'isi teks', x: 0.5, y: 0.3, size: 100 });
  const [box, setBox] = useState(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));

  useEffect(() => {
    const fonts = Promise.all(['700 52px Inter', '500 34px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    setBox(renderQuestion(canvas.current, o));
  }, [o, ready]);

  /* posisi jari sebagai pecahan 0..1 dari gambar */
  const point = (e) => {
    const r = stage.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const center = () => ({ x: (box.x + box.w / 2) / box.W, y: (box.y + box.h / 2) / box.H });
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    const c = center();
    drag.current = { x: p.x - c.x, y: p.y - c.y };
  };
  const move = (e) => {
    if (!drag.current) return;
    const p = point(e);
    const x = clamp(p.x - drag.current.x);
    const y = clamp(p.y - drag.current.y);
    setO((v) => ({ ...v, x, y }));
  };
  const up = () => {
    drag.current = null;
  };
  const nudge = (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const c = center();
    setO((v) => ({ ...v, x: clamp(c.x + step[0] * 0.02), y: clamp(c.y + step[1] * 0.02) }));
  };

  const pick = async (file) => {
    try {
      setMessage('');
      set('photo')(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  const download = async () => saveBlob(await toBlob(canvas.current), 'kartu-pertanyaan.png');
  const share = async () => {
    try {
      const file = new File([await toBlob(canvas.current)], 'kartu-pertanyaan.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };
  const percent = (v, total) => `${(v / total) * 100}%`;

  return (
    <ToolLayout
      form={
        <>
          <FileButton primary={!o.photo} onFile={pick}>{o.photo ? 'Ganti foto' : 'Pilih foto dari galeri'}</FileButton>
          <label className="block">
            <span className="label">Judul kartu</span>
            <input className="input" maxLength={30} value={o.title} onChange={(e) => set('title')(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Isi teks</span>
            <textarea className="input min-h-24" maxLength={160} value={o.text} onChange={(e) => set('text')(e.target.value)} />
          </label>
          <Slider label="Ukuran kotak" value={o.size} min={50} max={120} step={1} onChange={set('size')} show={`${o.size}%`} />
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
          <p className="text-xs text-(--muted)">Geser kotaknya langsung di gambar.</p>
        </>
      }
      preview={
        <div ref={stage} className="relative mx-auto w-full max-w-[360px]">
          <canvas ref={canvas} className="block h-auto w-full rounded-xl" />
          {box && (
            <div
              role="button"
              tabIndex={0}
              aria-label="Geser kotak pertanyaan"
              className="absolute cursor-move touch-none select-none"
              style={{ left: percent(box.x, box.W), top: percent(box.y, box.H), width: percent(box.w, box.W), height: percent(box.h, box.H) }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={nudge}
            />
          )}
        </div>
      }
    />
  );
}
