'use client';

import { useEffect, useRef, useState } from 'react';
import { renderNoteChat, DEFAULTS, W, H } from '../lib/notechat';
import { renderLongPress } from '../lib/longpress';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, Slider, ToolLayout } from './ui';

export default function NoteChatTool() {
  const canvas = useRef(null);
  const [version, setVersion] = useState('menu');
  const [menu, setMenu] = useState({ text: 'udah lama ngilang, sekarang waktunya balik lagi', time: '21.38' });
  const [data, setData] = useState(DEFAULTS);
  const [avatar, setAvatar] = useState(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const isMenu = version === 'menu';
  const o = data[version] || data.v1;
  const set = (key) => (value) => setData((d) => ({ ...d, [version]: { ...d[version], [key]: value } }));

  useEffect(() => {
    const fonts = Promise.all(['400 52px Inter', '500 40px Inter', '600 34px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (version === 'menu') renderLongPress(canvas.current, menu);
    else renderNoteChat(canvas.current, version, { ...data[version], avatar });
  }, [version, data, menu, avatar, ready]);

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
          <Segmented label="Versi" value={version} onChange={setVersion} options={[['menu', 'Tekan lama'], ['v1', 'Catatan 1'], ['v2', 'Catatan 2']]} />
          {isMenu ? (
            <>
              <label className="block">
                <span className="label">Teks pesan</span>
                <textarea className="input min-h-24" maxLength={160} value={menu.text} onChange={(e) => setMenu((m) => ({ ...m, text: e.target.value }))} />
              </label>
              <label className="block">
                <span className="label">Jam</span>
                <input className="input" maxLength={5} value={menu.time} onChange={(e) => setMenu((m) => ({ ...m, time: e.target.value }))} />
              </label>
            </>
          ) : (
            <>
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
            </>
          )}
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
