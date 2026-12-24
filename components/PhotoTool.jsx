'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { enhance, targetSize } from '../lib/enhance';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Slider, ToolLayout } from './ui';

export default function PhotoTool() {
  const canvas = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [strength, setStrength] = useState(60);
  const [original, setOriginal] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const pick = async (file) => {
    try {
      setError('');
      const image = await loadImage(file);
      setPhoto({ image, name: file.name.replace(/\.[^.]+$/, ''), png: file.type === 'image/png' });
    } catch (e) {
      setError(e.message);
    }
  };

  // Pratinjau memakai salinan kecil supaya ringan
  useEffect(() => {
    if (!photo) return;
    const timer = setTimeout(() => {
      const result = enhance(photo.image, 'hd', original ? 0 : strength);
      const c = canvas.current;
      c.width = result.width;
      c.height = result.height;
      c.getContext('2d').drawImage(result, 0, 0);
    }, 150);
    return () => clearTimeout(timer);
  }, [photo, strength, original]);

  const download = async (target) => {
    setBusy(target);
    setError('');
    await new Promise((r) => setTimeout(r, 60)); // beri waktu spinner tampil
    try {
      const out = enhance(photo.image, target, strength);
      const type = photo.png ? 'image/png' : 'image/jpeg';
      saveBlob(await toBlob(out, type, 0.95), `${photo.name}-${target}.${photo.png ? 'png' : 'jpg'}`);
    } catch {
      setError('Perangkat kehabisan memori. Coba unduh versi HD atau foto yang lebih kecil.');
    }
    setBusy('');
  };

  const label = (target) => {
    const { width, height } = targetSize(photo.image, target);
    return `${width}×${height}`;
  };

  return (
    <ToolLayout
      form={
        <>
          <FileButton primary onFile={pick}>Pilih foto dari galeri</FileButton>
          {photo && (
            <>
              <p className="text-sm text-(--muted)">Ukuran asli: {photo.image.width}×{photo.image.height}</p>
              <Slider label="Ketajaman" value={strength} min={0} max={150} onChange={setStrength} />
              <button className="btn w-full" aria-pressed={original} onClick={() => setOriginal((o) => !o)}>
                {original ? 'Lihat hasil tajam' : 'Bandingkan dengan asli'}
              </button>
              {['hd', '4k'].map((t) => (
                <button key={t} className="btn btn-primary" disabled={!!busy} onClick={() => download(t)}>
                  {busy === t && <LoaderCircle size={18} className="animate-spin" />}
                  Download {t.toUpperCase()} ({label(t)})
                </button>
              ))}
            </>
          )}
          <p className="text-xs text-(--muted)">Foto diperbesar dan ditajamkan di perangkatmu. Ini bukan AI, jadi detail yang sudah hilang tidak bisa kembali.</p>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </>
      }
      preview={
        <>
          {!photo && <p className="py-16 text-center text-(--muted)">Belum ada foto.</p>}
          <canvas ref={canvas} width={0} height={0} className={`mx-auto max-h-[75vh] max-w-full rounded-xl ${photo ? 'block' : 'hidden'}`} />
        </>
      }
    />
  );
}
