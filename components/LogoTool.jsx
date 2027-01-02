'use client';

import { useEffect, useRef, useState } from 'react';
import { LOGOS, drawLogo, loadLogoFonts } from '../lib/logos';
import { saveBlob, toBlob } from '../lib/files';

function picture(name) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `/logo/${name}.webp`;
  });
}

export default function LogoTool() {
  const [id, setId] = useState(LOGOS[0].id);
  const [texts, setTexts] = useState(() => Object.fromEntries(LOGOS.map((l) => [l.id, { text: l.text, sub: l.sub || '' }])));
  const [images, setImages] = useState(null);
  const [error, setError] = useState('');
  const [thumbs, setThumbs] = useState({});
  const canvas = useRef(null);
  const logo = LOGOS.find((l) => l.id === id);
  const value = texts[id];

  useEffect(() => {
    let alive = true;
    const named = LOGOS.filter((l) => l.image);
    Promise.all([loadLogoFonts(), ...named.map((l) => picture(l.image))])
      .then(([, ...loaded]) => {
        if (!alive) return;
        const all = Object.fromEntries(named.map((l, i) => [l.id, loaded[i]]));
        setImages(all);
        const small = {};
        const full = document.createElement('canvas');
        const out = document.createElement('canvas');
        for (const l of LOGOS) {
          drawLogo(full, l.id, { text: l.text, sub: l.sub || '', image: all[l.id] });
          out.width = 160;
          out.height = 160;
          const ctx = out.getContext('2d');
          ctx.fillStyle = l.id === 'santai' || l.id === 'mofael' ? '#000' : '#fff';
          ctx.fillRect(0, 0, 160, 160);
          const h = (160 * l.h) / l.w;
          ctx.drawImage(full, 0, (160 - h) / 2, 160, h);
          small[l.id] = out.toDataURL('image/jpeg', 0.85);
        }
        setThumbs(small);
      })
      .catch(() => alive && setError('Logo gagal dimuat. Muat ulang halaman.'));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (images) drawLogo(canvas.current, id, { ...value, image: images[id] });
  }, [images, id, value]);

  const change = (key, next) => setTexts((all) => ({ ...all, [id]: { ...all[id], [key]: next } }));
  const download = async () => {
    try {
      saveBlob(await toBlob(canvas.current), `logo-${id}.png`);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="card mx-auto w-full max-w-xl min-w-0 space-y-4 p-4">
      <div>
        <span className="label">Pilih gaya</span>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {LOGOS.map((l) => (
            <button key={l.id} type="button" aria-label={l.name} aria-pressed={id === l.id} onClick={() => setId(l.id)} className={`size-20 flex-none overflow-hidden rounded-xl border-2 bg-(--fill) ${id === l.id ? 'border-(--glow)' : 'border-transparent'}`}>
              {thumbs[l.id] && <img src={thumbs[l.id]} alt="" className="size-full" />}
            </button>
          ))}
        </div>
      </div>
      <canvas ref={canvas} aria-label="Hasil logo" className="mx-auto block h-auto w-full rounded-xl bg-black/20" />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <label className="block">
        <span className="label">Nama CC</span>
        <input className="input" value={value.text} maxLength={14} onChange={(e) => change('text', e.target.value)} />
      </label>
      {logo.sub && (
        <label className="block">
          <span className="label">Tulisan kecil</span>
          <input className="input" value={value.sub} maxLength={16} onChange={(e) => change('sub', e.target.value)} />
        </label>
      )}
      <button type="button" className="btn btn-primary w-full" disabled={!images} onClick={download}>
        Download
      </button>
    </div>
  );
}
