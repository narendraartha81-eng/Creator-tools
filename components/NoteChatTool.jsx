'use client';

import { useEffect, useRef, useState } from 'react';
import { renderNoteChat, DEFAULTS, W, H } from '../lib/notechat';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, Slider, ToolLayout } from './ui';

export default function NoteChatTool() {
  const canvas = useRef(null);
  const [version, setVersion] = useState('v1');
  const [data, setData] = useState(DEFAULTS);
  const [avatar, setAvatar] = useState(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const o = data[version];
  const set = (key) => (value) => setData((d) => ({ ...d, [version]: { ...d[version], [key]: value } }));

  useEffect(() => {
    const fonts = Promise.all(['400 52px Inter', '500 40px Inter', '600 34px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderNoteChat(canvas.current, version, { ...data[version], avatar });
  }, [version, data, avatar, ready]);

  const pick = async (file) => {
    try {
      setMessage('');
      setAvatar(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  const name = `chat-tiktok-${version}.png`;
  const download = async () => saveBlob(await toBlob(canvas.current), name);
  const share = async () => {
    try {
      const file = new File([await toBlob(canvas.current)], name, { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };
  const field = (label, key, max, placeholder) => (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <input className="input" maxLength={max} placeholder={placeholder} value={o[key]} onChange={(e) => set(key)(e.target.value)} />
    </label>
  );

  return (
    <ToolLayout
      form={
        <>
          <Segmented label="Versi" value={version} onChange={setVersion} options={[['v1', 'V1'], ['v2', 'V2']]} />
          <FileButton onFile={pick}>Ganti foto profil</FileButton>
          <div className="grid grid-cols-2 gap-3">
            {field('Nama', 'name', 24)}
            {field('Waktu', 'time', 12)}
          </div>
          <label className="block">
            <span className="label">Teks catatan</span>
            <textarea className="input min-h-20" maxLength={90} value={o.note} onChange={(e) => set('note')(e.target.value)} />
          </label>
          {field('Teks balasan', 'reply', 60, `Balas ke ${o.name}`)}
          <Slider label="Kemiringan" value={o.tilt} min={0} max={15} step={1} onChange={set('tilt')} show={`${o.tilt}°`} />
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
          <p className="text-xs text-(--muted)">Untuk konten hiburan. Ada penanda “simulasi” kecil di pojok kanan bawah.</p>
        </>
      }
      preview={<canvas ref={canvas} width={W} height={H} className="mx-auto block h-auto w-full max-w-[360px] rounded-xl" />}
    />
  );
}
