'use client';

import { useRef, useState } from 'react';
import { erase } from '../lib/erase';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, ToolLayout } from './ui';

export default function EraseTool() {
  const canvas = useRef(null);
  const start = useRef(null);
  const history = useRef([]);
  const [size, setSize] = useState(null);
  const [steps, setSteps] = useState(0);
  const [mode, setMode] = useState('text');
  const [rect, setRect] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const open = async (file) => {
    try {
      const image = await loadImage(file);
      const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
      const c = canvas.current;
      c.width = Math.round(image.width * scale);
      c.height = Math.round(image.height * scale);
      c.getContext('2d', { willReadFrequently: true }).drawImage(image, 0, 0, c.width, c.height);
      history.current = [];
      setSteps(0);
      setMessage('');
      setSize({ w: c.width, h: c.height });
    } catch (e) {
      setMessage(e.message);
    }
  };

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  };
  const down = (e) => {
    if (!size || busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = point(e);
  };
  const move = (e) => {
    if (!start.current) return;
    const a = start.current;
    const b = point(e);
    setRect({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  };
  const up = () => {
    start.current = null;
    if (!rect || rect.w * size.w < 8 || rect.h * size.h < 8) return setRect(null);
    if (rect.w * rect.h > 0.2) {
      setRect(null);
      return setMessage('Kotaknya terlalu besar. Kotaki watermarknya saja.');
    }
    setBusy(true);
    setMessage('');
    /* beri jeda supaya tulisan "Menghapus" sempat tampil */
    setTimeout(() => {
      const undo = erase(canvas.current, { x: rect.x * size.w, y: rect.y * size.h, w: rect.w * size.w, h: rect.h * size.h }, mode);
      if (undo) {
        history.current = [...history.current.slice(-7), undo];
        setSteps(history.current.length);
      } else setMessage('Tidak ketemu tulisan putih di kotak itu. Coba pilih "Seluruh kotak".');
      setRect(null);
      setBusy(false);
    }, 60);
  };

  const back = () => {
    const last = history.current.pop();
    if (last) canvas.current.getContext('2d').putImageData(last.data, last.x, last.y);
    setSteps(history.current.length);
  };
  const download = async () => saveBlob(await toBlob(canvas.current), 'tanpa-wm.png');
  const share = async () => {
    try {
      const image = new File([await toBlob(canvas.current)], 'tanpa-wm.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [image] })) throw new Error('unsupported');
      await navigator.share({ files: [image] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };

  return (
    <ToolLayout
      form={
        <>
          <FileButton primary={!size} onFile={open}>{size ? 'Ganti foto' : 'Pilih foto dari galeri'}</FileButton>
          <Segmented label="Yang dihapus" value={mode} onChange={setMode} options={[['text', 'Tulisan putih'], ['box', 'Seluruh kotak']]} />
          <p className="text-xs text-(--muted)">Geser jari di foto untuk mengotaki watermark. Pakai hanya untuk foto buatanmu sendiri atau yang sudah diizinkan pembuatnya.</p>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
        </>
      }
      preview={
        <div className="space-y-3">
          <div className="flex justify-center">
            <div className={`relative touch-none select-none ${size ? '' : 'hidden'}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => ((start.current = null), setRect(null))}>
              <canvas ref={canvas} className="block h-auto max-h-[60vh] w-auto max-w-full rounded-xl" />
              {rect && <div className="pointer-events-none absolute border-2 border-(--accent) bg-(--on)" style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }} />}
            </div>
          </div>
          {!size && <p className="py-10 text-center text-sm text-(--muted)">Foto belum dipilih.</p>}
          {busy && <p role="status" className="text-center text-sm text-(--muted)">Menghapus…</p>}
          {size && (
            <>
              <button type="button" className="btn w-full" disabled={!steps || busy} onClick={back}>Urungkan</button>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={download}>Download PNG</button>
              <button type="button" className="btn w-full" disabled={busy} onClick={share}>Bagikan</button>
            </>
          )}
        </div>
      }
    />
  );
}
