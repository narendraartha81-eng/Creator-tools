'use client';

import { useEffect, useRef, useState } from 'react';
import { renderBrat } from '../lib/brat';
import { loadFonts, saveBlob, toBlob } from '../lib/files';
import { Segmented, Slider, ToolLayout } from './ui';

export default function BratTool() {
  const canvas = useRef(null);
  const [options, setOptions] = useState({ text: 'isi teks', theme: 'white', lower: true, layout: 'top', blur: 1.8 });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }));

  useEffect(() => {
    loadFonts().then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderBrat(canvas.current, options);
  }, [options, ready]);

  const download = async () => saveBlob(await toBlob(canvas.current), 'brat-sticker.png');
  const downloadWebp = async () => {
    const small = document.createElement('canvas');
    small.width = small.height = 512;
    small.getContext('2d').drawImage(canvas.current, 0, 0, 512, 512);
    const blob = await toBlob(small, 'image/webp', 0.92);
    saveBlob(blob, blob.type === 'image/webp' ? 'brat-sticker.webp' : 'brat-sticker-512.png');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(canvas.current) })]);
      setMessage('Gambar disalin. Tinggal tempel di WhatsApp.');
    } catch {
      setMessage('Browser ini menolak menyalin gambar. Pakai Download PNG.');
    }
  };

  return (
    <ToolLayout
      form={
        <>
          <label className="block">
            <span className="label">Teks</span>
            <textarea className="input min-h-32" value={options.text} onChange={(e) => set('text')(e.target.value)} />
          </label>
          <Segmented label="Tema warna" value={options.theme} onChange={set('theme')} options={[['white', 'White'], ['classic', 'Classic'], ['invert', 'Invert']]} />
          <Segmented label="Huruf" value={options.lower} onChange={set('lower')} options={[[true, 'huruf kecil'], [false, 'Asli / BESAR']]} />
          <Segmented label="Tata letak" value={options.layout} onChange={set('layout')} options={[['top', 'Rata atas'], ['fill', 'Penuhi kotak']]} />
          <Slider label="Blur (px)" value={options.blur} min={0} max={4} step={0.1} onChange={set('blur')} />
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={copy}>Copy Gambar ke Clipboard</button>
          <button className="btn w-full" onClick={downloadWebp}>Download Stiker WebP (512×512)</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
        </>
      }
      preview={<canvas ref={canvas} width={1000} height={1000} className="mx-auto block h-auto w-full max-w-[560px] rounded-xl" />}
    />
  );
}
