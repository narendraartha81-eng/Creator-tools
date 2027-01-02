'use client';

/* Buat Sendiri: design jadi yang karakternya dikosongkan, diisi karakter dari foto sendiri */
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { qrCard } from '../lib/draw';
import { COLORS, SPOTS, blank, drawCharacter, drawExtras, outline, recolor, rectOf } from '../lib/qrisSpots';
import { toCanvas } from './Cropper';
import ScribbleCut, { trim } from './ScribbleCut';
import { FileButton, Slider } from './ui';

const START = { zoom: 100, x: 0, y: 0 };
const clampZoom = (z) => Math.round(Math.min(220, Math.max(40, z)));

/* foto PNG yang latarnya sudah bersih tidak perlu dicoret */
function transparent(canvas) {
  const { width, height } = canvas;
  const px = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  let clear = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 40) clear += 1;
  return clear > width * height * 0.05;
}

export default function QrisCustom({ design, images, error, paintText, textKey, qr, head, fields, qrControls }) {
  const spot = SPOTS[design.id];
  const [source, setSource] = useState(null);
  const [cut, setCut] = useState(null);
  const [cutting, setCutting] = useState(false);
  const [color, setColor] = useState(null);
  const [pos, setPos] = useState(START);
  const [message, setMessage] = useState('');
  const canvas = useRef(null);
  const input = useRef(null);
  const panel = useRef(null);
  const drag = useRef({ points: new Map(), start: null });

  const width = design.size * design.scale;
  const height = (design.height || design.size) * design.scale;

  const back = useMemo(() => images && recolor(images[0], color, spot), [images, color, spot]);
  const front = useMemo(() => images?.[1] && recolor(images[1], color, spot), [images, color, spot]);
  const text = useMemo(() => {
    if (!images) return null;
    const layer = blank(width, height);
    const ctx = layer.getContext('2d');
    ctx.scale(design.scale, design.scale);
    ctx.imageSmoothingQuality = 'high';
    paintText(ctx);
    return recolor(layer, color, spot);
  }, [images, design, textKey, color, spot]); // eslint-disable-line react-hooks/exhaustive-deps
  const art = useMemo(() => cut && outline(cut, spot, color), [cut, spot, color]);

  useEffect(() => {
    const el = canvas.current;
    el.width = width;
    el.height = height;
    if (!back) return;
    const ctx = el.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(design.scale, design.scale);
    const w = design.size;
    const h = design.height || design.size;
    ctx.drawImage(back, 0, 0, w, h);
    if (art) drawCharacter(ctx, art, cut, spot, pos);
    if (front) ctx.drawImage(front, 0, 0, w, h);
    if (art) drawExtras(ctx, art, cut, spot);
    if (text) ctx.drawImage(text, 0, 0, w, h);
    if (!art) {
      const [x, y, aw, ah] = spot.area;
      const size = design.size / 26;
      const cx = x + aw / 2;
      const cy = y + ah * 0.45;
      ctx.font = `700 ${size}px Roboto, Arial, sans-serif`;
      const pill = ctx.measureText('+ Foto kamu').width + size * 1.6;
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.beginPath();
      ctx.roundRect(cx - pill / 2, cy - size, pill, size * 2, size);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+ Foto kamu', cx, cy + 1);
      ctx.textAlign = 'left';
    }
    qrCard(ctx, qr, design.box);
  }, [back, front, text, art, cut, pos, qr, design, spot, width, height]);

  /* selama karakternya digeser, halaman jangan ikut bergulir */
  useEffect(() => {
    const el = canvas.current;
    const stop = (e) => drag.current.points.size && e.preventDefault();
    el.addEventListener('touchmove', stop, { passive: false });
    return () => el.removeEventListener('touchmove', stop);
  }, []);

  useEffect(() => setPos(START), [design.id]);
  useEffect(() => {
    if (cutting) panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [cutting]);

  const pick = async (file) => {
    try {
      const photo = toCanvas(await loadImage(file), 1600);
      setMessage('');
      setSource(photo);
      setPos(START);
      if (transparent(photo)) {
        setCut(trim(photo));
        setCutting(false);
      } else {
        setCut(null);
        setCutting(true);
      }
    } catch (e) {
      setMessage(e.message);
    }
  };

  const at = (e) => {
    const box = canvas.current.getBoundingClientRect();
    const k = design.size / box.width;
    return [(e.clientX - box.left) * k, (e.clientY - box.top) * k];
  };
  const inside = ([px, py], [x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h;
  const begin = () => {
    const list = [...drag.current.points.values()];
    drag.current.start = { list, pos, gap: list[1] ? Math.hypot(list[0][0] - list[1][0], list[0][1] - list[1][1]) : 0 };
  };
  const down = (e) => {
    const p = at(e);
    if (!cut) return;
    if (!drag.current.points.size && !inside(p, rectOf(cut, spot, pos))) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current.points.set(e.pointerId, p);
    begin();
  };
  const move = (e) => {
    const { points, start } = drag.current;
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, at(e));
    const list = [...points.values()];
    if (list.length > 1 && start.gap) {
      const gap = Math.hypot(list[0][0] - list[1][0], list[0][1] - list[1][1]);
      setPos({ ...start.pos, zoom: clampZoom((start.pos.zoom * gap) / start.gap) });
    } else {
      setPos({ ...start.pos, x: start.pos.x + list[0][0] - start.list[0][0], y: start.pos.y + list[0][1] - start.list[0][1] });
    }
  };
  const up = (e) => {
    if (!drag.current.points.delete(e.pointerId)) return;
    if (drag.current.points.size) begin();
  };

  const download = async () => {
    try {
      saveBlob(await toBlob(canvas.current), `design-qris-${design.id}-custom.png`);
      setMessage('');
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <div className="card mx-auto w-full max-w-xl min-w-0 space-y-4 p-4">
      {head}
      <canvas
        ref={canvas}
        aria-label="Hasil design"
        className="mx-auto block h-auto w-full rounded-xl bg-black/20 select-none"
        onClick={(e) => !cut && inside(at(e), spot.area) && input.current.click()}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      {error && <p className="text-sm text-red-400">Template gagal dimuat. Muat ulang halaman.</p>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) pick(file);
        }}
      />
      <div ref={panel} className="space-y-3">
        <div className="flex gap-2">
          <div className="grid flex-1">
            <FileButton primary={!source} onFile={pick}>
              {source ? 'Ganti karakter' : 'Pilih foto karakter'}
            </FileButton>
          </div>
          {source && !cutting && (
            <button type="button" className="btn" onClick={() => setCutting(true)}>
              Coret ulang
            </button>
          )}
        </div>
        {message && <p className="text-sm text-red-400">{message}</p>}
        {source && cutting && (
          <ScribbleCut
            src={source}
            onDone={(result) => {
              setCut(result);
              setCutting(false);
              setPos(START);
              canvas.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }}
          />
        )}
      </div>
      {cut && (
        <div className="space-y-2">
          <p className="text-sm opacity-70">Geser karakternya langsung di gambar, cubit dua jari untuk memperbesar.</p>
          <Slider label="Ukuran karakter" min={40} max={220} value={pos.zoom} show={`${pos.zoom}%`} onChange={(zoom) => setPos((p) => ({ ...p, zoom }))} />
          <button type="button" className="btn w-full" onClick={() => setPos(START)}>
            Kembalikan posisi
          </button>
        </div>
      )}
      <div>
        <span className="label">Warna</span>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={!color} onClick={() => setColor(null)} className={`h-9 rounded-full border-2 px-3 text-sm font-semibold ${color ? 'border-(--line)' : 'border-(--glow)'}`}>
            Asli
          </button>
          {COLORS.map(([name, hex]) => (
            <button key={hex} type="button" aria-label={`Warna ${name}`} aria-pressed={color === hex} onClick={() => setColor(hex)} className={`size-9 rounded-full border-2 ${color === hex ? 'border-white' : 'border-transparent'}`} style={{ background: hex }} />
          ))}
        </div>
      </div>
      {qrControls}
      {fields}
      <button type="button" className="btn btn-primary w-full" disabled={!(back && qr && cut)} onClick={download}>
        Download
      </button>
      {!(qr && cut) && <p className="text-center text-sm opacity-70">Isi foto karakter dan foto QRIS dulu.</p>}
    </div>
  );
}
