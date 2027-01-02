'use client';

/* Coret bagian yang mau diambil, latarnya dibuang otomatis */
import { useEffect, useRef, useState } from 'react';
import { segment, refine } from '../lib/cutout';
import { Segmented, Slider } from './ui';

const WORK = 420; /* ukuran hitung */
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
  const scanned = useRef(null); /* hasil hitung, sebelum dirapikan manual */
  const loop = useRef(null);
  const pointer = useRef(null);
  const timer = useRef(0);
  const [way, setWay] = useState('lingkar');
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
    drawStrokes(ctx, VIEW, ['#22e06b', '#ff4d5e'], strokes.current);
    if (current.current?.way === 'rapi') drawStrokes(ctx, VIEW, ['#22e06b', '#ff4d5e'], [current.current]);
    ctx.globalAlpha = 1;
    const ring = current.current?.way === 'lingkar' ? current.current.points : loop.current;
    if (ring) {
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#22e06b';
      ctx.beginPath();
      ring.forEach(([x, y], i) => (i ? ctx.lineTo(x * VIEW, y * VIEW) : ctx.moveTo(x * VIEW, y * VIEW)));
      if (!current.current) ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (pointer.current && current.current) loupe(ctx, el);
  };

  /* kaca pembesar di pojok, supaya bagian di bawah jari tetap kelihatan */
  function loupe(ctx, el) {
    const [px, py] = pointer.current.map((v) => v * VIEW);
    const r = el.width * 0.17;
    const cx = px < el.width / 2 ? el.width - r - 8 : r + 8;
    const cy = r + 8;
    const take = r / 2.4;
    const copy = blank(take * 2, take * 2);
    copy.getContext('2d').drawImage(el, px - take, py - take, take * 2, take * 2, 0, 0, take * 2, take * 2);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.clip();
    ctx.drawImage(copy, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
  }

  function drawStrokes(ctx, k, colors, list) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of list) {
      if (s.way === 'rapi' && list === strokes.current) continue;
      ctx.strokeStyle = colors[s.tool - 1];
      ctx.lineWidth = s.size * k;
      ctx.beginPath();
      ctx.moveTo(s.points[0][0] * k, s.points[0][1] * k);
      for (const [x, y] of s.points) ctx.lineTo(x * k + 0.01, y * k);
      ctx.stroke();
    }
  }

  /* kuas rapikan langsung mengubah hasil, tanpa dihitung ulang */
  const finish = () => {
    const { w, h } = work.current;
    const manual = strokes.current.filter((s) => s.way === 'rapi');
    if (!scanned.current && !manual.length) {
      mask.current = null;
      return;
    }
    const out = scanned.current ? scanned.current.slice() : new Uint8Array(w * h).fill(1);
    for (const s of manual) {
      const c = blank(w, h);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = s.size;
      ctx.strokeStyle = '#000';
      ctx.beginPath();
      ctx.moveTo(s.points[0][0], s.points[0][1]);
      for (const [x, y] of s.points) ctx.lineTo(x + 0.01, y);
      ctx.stroke();
      const d = ctx.getImageData(0, 0, w, h).data;
      for (let i = 0; i < out.length; i += 1) if (d[i * 4 + 3] > 127) out[i] = s.tool === 1 ? 1 : 0;
    }
    mask.current = out;
  };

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
    loop.current = null;
    scanned.current = null;
    mask.current = null;
    setStatus('awal');
    paint();
    return () => clearTimeout(timer.current);
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  const scan = () => {
    clearTimeout(timer.current);
    if (!loop.current && !strokes.current.some((s) => s.way === 'coret' && s.tool === 1)) return;
    setStatus('memindai');
    timer.current = setTimeout(() => {
      const { w, h, px } = work.current;
      const marks = blank(w, h);
      const ctx = marks.getContext('2d', { willReadFrequently: true });
      const seeds = new Uint8Array(w * h);
      if (loop.current) {
        ctx.beginPath();
        loop.current.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.fill();
        const inside = ctx.getImageData(0, 0, w, h).data;
        for (let i = 0; i < seeds.length; i += 1) seeds[i] = inside[i * 4 + 3] > 127 ? 3 : 2;
        ctx.clearRect(0, 0, w, h);
      }
      drawStrokes(ctx, 1, ['#f00', '#00f'], strokes.current.filter((s) => s.way === 'coret'));
      const d = ctx.getImageData(0, 0, w, h).data;
      for (let i = 0; i < seeds.length; i += 1) if (d[i * 4 + 3] > 127) seeds[i] = d[i * 4] > d[i * 4 + 2] ? 1 : 2;
      scanned.current = segment(px, w, h, seeds);
      finish();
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
    pointer.current = point(e);
    current.current = { way, tool, size, points: [pointer.current] };
    if (way === 'coret') strokes.current.push(current.current);
    paint();
  };
  const move = (e) => {
    if (!current.current) return;
    pointer.current = point(e);
    current.current.points.push(pointer.current);
    paint();
  };
  const up = () => {
    const done = current.current;
    if (!done) return;
    current.current = null;
    if (done.way === 'lingkar') {
      if (done.points.length < 8) return paint();
      loop.current = done.points;
      strokes.current = strokes.current.filter((s) => s.way !== 'coret');
      scan();
    } else if (done.way === 'rapi') {
      strokes.current.push(done);
      finish();
      setStatus('selesai');
    } else scan();
    paint();
  };
  const reset = () => {
    clearTimeout(timer.current);
    strokes.current = [];
    loop.current = null;
    scanned.current = null;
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
      <p className="text-sm font-semibold">Potong karakternya</p>
      <Segmented options={[['lingkar', 'Lingkari'], ['coret', 'Coret'], ['rapi', 'Rapikan']]} value={way} onChange={setWay} />
      <canvas
        ref={view}
        aria-label="Coret foto"
        className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full cursor-crosshair touch-none rounded-lg"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      {way !== 'lingkar' && (
        <>
          <Segmented options={[[1, 'Ambil (hijau)'], [2, 'Buang (merah)']]} value={tool} onChange={setTool} />
          <Slider label="Ukuran kuas" min={6} max={48} value={size} onChange={setSize} />
        </>
      )}
      <p className="text-sm opacity-70" aria-live="polite">
        {status === 'memindai' && 'Memindai objek...'}
        {status === 'kosong' && 'Belum ada yang terambil. Coba lingkari lagi.'}
        {status !== 'memindai' && status !== 'kosong' && way === 'lingkar' && (status === 'awal' ? 'Gambar lingkaran di sekeliling karakternya, satu tarikan.' : 'Belum pas? Lingkari ulang, atau betulkan di Coret dan Rapikan.')}
        {status !== 'memindai' && status !== 'kosong' && way === 'coret' && 'Coret sedikit di bagian yang hilang (hijau) atau latar yang ikut (merah).'}
        {status !== 'memindai' && status !== 'kosong' && way === 'rapi' && 'Kuas ini menambah atau menghapus persis di tempat yang kamu usap.'}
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
