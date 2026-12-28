'use client';

import { useEffect, useRef, useState } from 'react';
import { renderGrunge, renderLaptop, renderLobby, W, H } from '../lib/textcards';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, ToolLayout } from './ui';

/* gambar ulang setiap isian berubah, setelah huruf selesai dimuat */
function useCanvas(render, data) {
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const fonts = Promise.all(['700 100px RelicLaptop', '900 100px RelicGrunge', '400 56px Roboto'].map((f) => document.fonts.load(f).catch(() => {})));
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

export function LobbyChatTool() {
  const [o, setO] = useState({ version: 'v1', title: 'MABAR RANK', name: 'Cyaa?', level: '407', gender: 'f', photo: null, messages: ['mabar gak nichh??', 'jago bgt loh', 'when yh bisa mabar', 'need duo ngga?'] });
  const [error, setError] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));
  const canvas = useCanvas(renderLobby, o);
  const pick = async (file) => {
    try {
      setError('');
      set('photo')(await loadImage(file));
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <Layout canvas={canvas} file="chat-lobi.png">
      <Segmented label="Versi" value={o.version} onChange={set('version')} options={[['v1', 'V1'], ['v2', 'V2']]} />
      <FileButton primary={!o.photo} onFile={pick}>{o.photo ? 'Ganti foto profil' : 'Pilih foto profil dari galeri'}</FileButton>
      {error && <p role="alert" className="text-sm text-(--muted)">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nama" value={o.name} onChange={set('name')} max={20} />
        {o.version === 'v1' && <Field label="Angka emas" value={o.level} onChange={set('level')} max={5} />}
      </div>
      <Segmented label="Simbol" value={o.gender} onChange={set('gender')} options={[['f', '♀'], ['m', '♂'], ['none', 'Tanpa']]} />
      <Field label="Judul atas" value={o.title} onChange={set('title')} max={18} />
      {o.messages.map((text, i) => (
        <Field key={i} label={`Chat ${i + 1}`} value={text} max={48} onChange={(value) => set('messages')(o.messages.map((m, j) => (j === i ? value : m)))} />
      ))}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn" disabled={o.messages.length >= 4} onClick={() => set('messages')([...o.messages, 'halo'])}>+ Chat</button>
        <button type="button" className="btn" disabled={o.messages.length <= 1} onClick={() => set('messages')(o.messages.slice(0, -1))}>Hapus chat</button>
      </div>
      <p className="text-xs text-(--muted)">Ada penanda “simulasi” kecil di pojok kanan.</p>
    </Layout>
  );
}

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

export const LaptopTool = () => <TextOnly render={renderLaptop} file="teks-laptop.png" start={'GAUSAH SOK\nMANTEP, YANG\nMANTEP AJA\nGUE CUEKIN'} hint="Tekan Enter untuk pindah baris. Ukuran huruf menyesuaikan." />;
export const GrungeTool = () => <TextOnly render={renderGrunge} file="teks-grunge.png" start={'DUA JARI\nBUKAN\nDUA ORANG\nSATU HATI'} hint="Tekan Enter untuk pindah baris." />;
