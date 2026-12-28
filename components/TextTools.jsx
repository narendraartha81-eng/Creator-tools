'use client';

import { useEffect, useRef, useState } from 'react';
import { renderGrunge, W, H } from '../lib/textcards';
import { saveBlob, toBlob } from '../lib/files';
import { ToolLayout } from './ui';

/* gambar ulang setiap isian berubah, setelah huruf selesai dimuat */
function useCanvas(render, data) {
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const fonts = Promise.all(['700 100px RelicNick', '900 100px RelicGrunge', '400 56px Roboto'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    render(canvas.current, data);
  }, [render, data, ready]);
  return canvas;
}

function Layout({ canvas, file, children }) {
  const [message, setMessage] = useState('');
  const download = async () => saveBlob(await toBlob(canvas.current), file);
  const share = async () => {
    try {
      const image = new File([await toBlob(canvas.current)], file, { type: 'image/png' });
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
          {children}
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
        </>
      }
      preview={<canvas ref={canvas} width={W} height={H} className="mx-auto block h-auto w-full max-w-[360px] rounded-xl" />}
    />
  );
}

const Field = ({ label, value, onChange, max }) => (
  <label className="block min-w-0">
    <span className="label">{label}</span>
    <input className="input" maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
);

function TextOnly({ render, file, start, hint }) {
  const [o, setO] = useState({ text: start });
  const canvas = useCanvas(render, o);
  return (
    <Layout canvas={canvas} file={file}>
      <label className="block">
        <span className="label">Teks</span>
        <textarea className="input min-h-32" maxLength={120} value={o.text} onChange={(e) => setO({ text: e.target.value })} />
      </label>
      <p className="text-xs text-(--muted)">{hint}</p>
    </Layout>
  );
}

export const GrungeTool = () => <TextOnly render={renderGrunge} file="teks-grunge.png" start={'DUA JARI\nBUKAN\nDUA ORANG\nSATU HATI'} hint="Tekan Enter untuk pindah baris." />;

/* ---------- Lobby FF: foto lobi asli, hanya nama yang ditulis ---------- */

const bar = [{ x: 565, y: 1529, w: 340 }]; /* nick di tengah bar, seperti di game */
const SCENES = [
  bar,
  [{ x: 571, y: 1593, w: 330 }],
  bar,
  [{ x: 240, y: 1530, w: 320 }, { x: 902, y: 1390, w: 300 }],
  bar,
  bar,
].map((slots, i) => ({ id: i + 1, slots }));

function renderLobbyFF(canvas, { img, slots, names }) {
  if (!img) return;
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  /* ukuran, lebar, dan warna diukur dari tulisan nick asli di game */
  ctx.font = '700 51.4px RelicNick, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(6,6,14,.95)';
  ctx.shadowBlur = 1;
  ctx.shadowOffsetX = 2.5;
  ctx.shadowOffsetY = 3.5;
  slots.forEach((slot, i) => {
    const width = ctx.measureText(names[i]).width;
    const squeeze = Math.min(0.84, slot.w / (width || 1));
    const gold = ctx.createLinearGradient(-width / 2, 0, width / 2, 0);
    gold.addColorStop(0, '#fbdd86');
    gold.addColorStop(1, '#f5a94c');
    ctx.save();
    ctx.translate(slot.x, slot.y + 13);
    ctx.scale(squeeze, 1);
    ctx.fillStyle = gold;
    ctx.fillText(names[i], 0, 0);
    ctx.restore();
  });
}

export function LobbyFFTool() {
  const [id, setId] = useState(1);
  const [names, setNames] = useState(['Nama Kamu', 'Nama Teman']);
  const [img, setImg] = useState(null);
  const [error, setError] = useState('');
  const { slots } = SCENES[id - 1];
  useEffect(() => {
    let active = true;
    const next = new Image();
    setImg(null);
    setError('');
    next.onload = () => active && setImg(next);
    next.onerror = () => active && setError('Gambar gagal dimuat. Cek internet lalu pilih lagi.');
    next.src = `/lobby/ff${id}.webp`;
    return () => {
      active = false;
    };
  }, [id]);
  const canvas = useCanvas(renderLobbyFF, { img, slots, names });
  return (
    <Layout canvas={canvas} file={`lobby-ff-${id}.png`}>
      <div>
        <span className="label">Pilih lobby</span>
        <div className="grid grid-cols-3 gap-2">
          {SCENES.map((scene) => (
            <button key={scene.id} type="button" aria-label={`Lobby ${scene.id}`} aria-pressed={id === scene.id} onClick={() => setId(scene.id)} className={`overflow-hidden rounded-lg border-2 ${id === scene.id ? 'border-(--accent)' : 'border-transparent'}`}>
              <img src={`/lobby/ff${scene.id}-t.webp`} alt="" className="aspect-[9/16] w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
      {slots.map((_, i) => (
        <Field key={i} label={slots.length > 1 ? `Nama ${i + 1}` : 'Nama'} value={names[i]} max={24} onChange={(value) => setNames(names.map((n, j) => (j === i ? value : n)))} />
      ))}
      {!img && !error && <p className="text-xs text-(--muted)">Memuat gambar…</p>}
      {error && <p role="alert" className="text-sm text-(--muted)">{error}</p>}
    </Layout>
  );
}
