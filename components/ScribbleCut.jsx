'use client';

/* Coret bagian yang mau diambil, latarnya dibuang otomatis */
import { useEffect, useRef, useState } from 'react';
import { segment, refine } from '../lib/cutout';
import { Segmented, Slider } from './ui';

const WORK = 320; /* ukuran hitung */
const VIEW = 2; /* tampilan 2x supaya coretan halus */

function blank(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* buang pinggiran kosong */
export function trim(canvas) {
  const { width: w, height: h } = canvas;
  const px = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let [l, t, r, b] = [w, h, -1, -1];
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1)
      if (px[(y * w + x) * 4 + 3] > 12) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
  if (r < l) return null;
  const out = blank(r - l + 1, b - t + 1);
  out.getContext('2d').drawImage(canvas, -l, -t);
  return out;
}

/* topeng kecil -> potongan resolusi penuh */
function cutFull(src, mask, w, h) {
  const k = Math.min(1, 1200 / Math.max(src.width, src.height));
  const full = blank(Math.round(src.width * k), Math.round(src.height * k));
  const ctx = full.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, full.width, full.height);
  const small = blank(w, h);
  const data = small.getContext('2d').createImageData(w, h);
  mask.forEach((on, i) => data.data.set([on * 255, 0, 0, 255], i * 4));
  small.getContext('2d').putImageData(data, 0, 0);
  const big = blank(full.width, full.height);
  const bctx = big.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingQuality = 'high';
  bctx.drawImage(small, 0, 0, full.width, full.height);
  const m = bctx.getImageData(0, 0, full.width, full.height).data;
  const coarse = new Float32Array(full.width * full.height);
  for (let i = 0; i < coarse.length; i += 1) coarse[i] = m[i * 4] / 255;
  const image = ctx.getImageData(0, 0, full.width, full.height);
  refine(image.data, full.width, full.height, coarse);
  ctx.putImageData(image, 0, 0);
  return trim(full);
}

export default function ScribbleCut({ src, onDone }) {
  const view = useRef(null);
  const work = useRef(null);
  const strokes = useRef([]);
  const current = useRef(null);
  const mask = useRef(null);
  const timer = useRef(0);
  const [tool, setTool] = useState(1);
  const [size, setSize] = useState(16);
  const [status, setStatus] = useState('awal');

  const paint = () => {
    const el = view.current;
    const { canvas, w, h } = work.current;
    const ctx = el.getContext('2d');
    ctx.clearRect(0, 0, el.width, el.height);
    if (mask.current) {
      /* latar yang dibuang jadi kotak-kotak, yang diambil tetap utuh */
      for (let y = 0; y < el.height; y += 20)
        for (let x = 0; x < el.width; x += 20) {
          ctx.fillStyle = (x + y) % 40 ? '#3a3a3e' : '#2a2a2e';
          ctx.fillRect(x, y, 20, 20);
        }
      ctx.globalAlpha = 0.22;
      ctx.drawImage(canvas, 0, 0, el.width, el.height);
      ctx.globalAlpha = 1;
      const keep = blank(w, h);
      const k = keep.getContext('2d');
      const data = k.createImageData(w, h);
      mask.current.forEach((on, i) => data.data.set([0, 0, 0, on * 255], i * 4));
      k.putImageData(data, 0, 0);
      const layer = blank(el.width, el.height);
      const l = layer.getContext('2d');
      l.drawImage(keep, 0, 0, el.width, el.height);
      l.globalCompositeOperation = 'source-in';
      l.drawImage(canvas, 0, 0, el.width, el.height);
      ctx.drawImage(layer, 0, 0);
    } else ctx.drawImage(canvas, 0, 0, el.width, el.height);
    ctx.globalAlpha = 0.5;
    drawStrokes(ctx, VIEW, ['#22e06b', '#ff4d5e']);
    ctx.globalAlpha = 1;
  };

  function drawStrokes(ctx, k, colors) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes.current) {
      ctx.strokeStyle = colors[s.tool - 1];
      ctx.lineWidth = s.size * k;
      ctx.beginPath();
      ctx.moveTo(s.points[0][0] * k, s.points[0][1] * k);
      for (const [x, y] of s.points) ctx.lineTo(x * k + 0.01, y * k);
      ctx.stroke();
    }
  }

  useEffect(() => {
    const k = Math.min(1, WORK / Math.max(src.width, src.height));
    const w = Math.max(8, Math.round(src.width * k));
    const h = Math.max(8, Math.round(src.height * k));
    const canvas = blank(w, h);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, h);
    work.current = { canvas, w, h, px: ctx.getImageData(0, 0, w, h).data };
    view.current.width = w * VIEW;
    view.current.height = h * VIEW;
    strokes.current = [];
    mask.current = null;
    setStatus('awal');
    paint();
    return () => clearTimeout(timer.current);
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  const scan = () => {
    clearTimeout(timer.current);
    if (!strokes.current.some((s) => s.tool === 1)) return;
    setStatus('memindai');
    timer.current = setTimeout(() => {
      const { w, h, px } = work.current;
      const marks = blank(w, h);
      const ctx = marks.getContext('2d', { willReadFrequently: true });
      drawStrokes(ctx, 1, ['#f00', '#00f']);
      const d = ctx.getImageData(0, 0, w, h).data;
      const seeds = new Uint8Array(w * h);
      for (let i = 0; i < seeds.length; i += 1) if (d[i * 4 + 3] > 127) seeds[i] = d[i * 4] > d[i * 4 + 2] ? 1 : 2;
      mask.current = segment(px, w, h, seeds);
      setStatus('selesai');
      paint();
    }, 250);
  };

  const point = (e) => {
    const box = view.current.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * work.current.w, ((e.clientY - box.top) / box.height) * work.current.h];
  };
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    clearTimeout(timer.current);
    current.current = { tool, size, points: [point(e)] };
    strokes.current.push(current.current);
    paint();
  };
  const move = (e) => {
    if (!current.current) return;
    current.current.points.push(point(e));
    paint();
  };
  const up = () => {
    if (!current.current) return;
    current.current = null;
    scan();
  };
  const reset = () => {
    clearTimeout(timer.current);
    strokes.current = [];
    mask.current = null;
    setStatus('awal');
    paint();
  };
  const use = () => {
    const { w, h } = work.current;
    const result = cutFull(src, mask.current, w, h);
    if (result) onDone(result);
    else setStatus('kosong');
  };

  return (
    <div className="space-y-3 rounded-2xl bg-(--fill) p-3">
      <p className="text-sm font-semibold">Coret bagian yang mau diambil</p>
      <canvas
        ref={view}
        aria-label="Coret foto"
        className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full cursor-crosshair touch-none rounded-lg"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <Segmented options={[[1, 'Ambil (hijau)'], [2, 'Buang (merah)']]} value={tool} onChange={setTool} />
      <Slider label="Ukuran kuas" min={6} max={40} value={size} onChange={setSize} />
      <p className="text-sm opacity-70" aria-live="polite">
        {status === 'awal' && 'Coret rambut, wajah, dan baju. Tidak perlu rapi.'}
        {status === 'memindai' && 'Memindai objek...'}
        {status === 'selesai' && 'Belum pas? Tambah coretan hijau di bagian yang hilang, merah di latar yang ikut.'}
        {status === 'kosong' && 'Belum ada yang terambil. Coret lagi di karakternya.'}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn" onClick={reset}>
          Ulang
        </button>
        <button type="button" className="btn btn-primary" disabled={status !== 'selesai'} onClick={use}>
          Pakai hasil
        </button>
      </div>
      <button type="button" className="w-full text-sm font-medium text-(--muted) underline" onClick={() => onDone(src)}>
        Pakai foto utuh tanpa dipotong
      </button>
    </div>
  );
}
