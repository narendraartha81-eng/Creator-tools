'use client';

import { useEffect, useRef, useState } from 'react';
import { renderNotif, W, H } from '../lib/notif';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, ToolLayout } from './ui';

const MAX = 5;

export default function NotifTool() {
  const canvas = useRef(null);
  const nextId = useRef(2);
  const [o, setO] = useState({ clock: '06:03', wallpaper: null, items: [{ id: 1, name: 'Nama Kontak', text: 'Halo, lagi apa?', when: 'now' }] });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));
  const change = (id, key, value) => setO((v) => ({ ...v, items: v.items.map((item) => (item.id === id ? { ...item, [key]: value } : item)) }));
  const add = () => {
    const id = nextId.current++;
    setO((v) => ({ ...v, items: [...v.items, { id, name: v.items.at(-1).name, text: 'Pesan baru', when: 'now' }] }));
  };
  const remove = (id) => setO((v) => ({ ...v, items: v.items.filter((item) => item.id !== id) }));

  useEffect(() => {
    const fonts = Promise.all(['700 290px Inter', '600 42px Inter', '400 42px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderNotif(canvas.current, o);
  }, [o, ready]);

  const pick = async (file) => {
    try {
      setMessage('');
      set('wallpaper')(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  const download = async () => saveBlob(await toBlob(canvas.current), 'notif-relic.png');
  const share = async () => {
    try {
      const file = new File([await toBlob(canvas.current)], 'notif-relic.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };

  return (
    <ToolLayout
      form={
        <>
          <label className="block">
            <span className="label">Jam</span>
            <input className="input" maxLength={5} value={o.clock} onChange={(e) => set('clock')(e.target.value)} />
          </label>
          {o.items.map((item, i) => (
            <fieldset key={item.id} className="space-y-2 rounded-2xl border border-(--line) p-3">
              <legend className="label px-1">Chat {i + 1}</legend>
              <div className="grid grid-cols-[1fr_6rem] gap-2">
                <input className="input min-w-0" aria-label={`Nama chat ${i + 1}`} maxLength={28} value={item.name} onChange={(e) => change(item.id, 'name', e.target.value)} />
                <input className="input min-w-0" aria-label={`Waktu chat ${i + 1}`} maxLength={10} value={item.when} onChange={(e) => change(item.id, 'when', e.target.value)} />
              </div>
              <textarea className="input min-h-16" aria-label={`Isi chat ${i + 1}`} maxLength={160} value={item.text} onChange={(e) => change(item.id, 'text', e.target.value)} />
              {o.items.length > 1 && <button type="button" className="btn w-full" onClick={() => remove(item.id)}>Hapus chat {i + 1}</button>}
            </fieldset>
          ))}
          <button type="button" className="btn w-full" disabled={o.items.length >= MAX} onClick={add}>Tambah chat</button>
          <FileButton onFile={pick}>Wallpaper dari galeri (opsional)</FileButton>
          {o.wallpaper && <button className="btn w-full" onClick={() => set('wallpaper')(null)}>Hapus wallpaper</button>}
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
