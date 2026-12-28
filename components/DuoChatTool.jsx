'use client';

import { useEffect, useRef, useState } from 'react';
import { renderDuo, W, H } from '../lib/duochat';
import { loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, ToolLayout } from './ui';

const MAX = 12;
const START = [
  { id: 1, me: false, text: 'Jadi nongkrong nanti?', time: '19:02' },
  { id: 2, me: true, text: 'Jadi dong, jam 8 ya', time: '19:03' },
];

export default function DuoChatTool() {
  const canvas = useRef(null);
  const nextId = useRef(3);
  const [o, setO] = useState({ name: 'Nama Teman', status: 'aktif', avatar: null, messages: START });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setO((v) => ({ ...v, [key]: value }));
  const change = (id, key, value) => setO((v) => ({ ...v, messages: v.messages.map((m) => (m.id === id ? { ...m, [key]: value } : m)) }));
  const add = (me) => {
    const id = nextId.current++;
    setO((v) => ({ ...v, messages: [...v.messages, { id, me, text: 'Pesan baru', time: v.messages.at(-1)?.time ?? '19:00' }] }));
  };
  const remove = (id) => setO((v) => ({ ...v, messages: v.messages.filter((m) => m.id !== id) }));

  useEffect(() => {
    const fonts = Promise.all(['400 44px Inter', '600 34px Inter', '700 50px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderDuo(canvas.current, o);
  }, [o, ready]);

  const pick = async (file) => {
    try {
      setMessage('');
      set('avatar')(await loadImage(file));
    } catch (e) {
      setMessage(e.message);
    }
  };
  const download = async () => saveBlob(await toBlob(canvas.current), 'relic-chat.png');
  const share = async () => {
    try {
      const file = new File([await toBlob(canvas.current)], 'relic-chat.png', { type: 'image/png' });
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
          <div className="grid grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="label">Nama</span>
              <input className="input" maxLength={24} value={o.name} onChange={(e) => set('name')(e.target.value)} />
            </label>
            <label className="block min-w-0">
              <span className="label">Status</span>
              <input className="input" maxLength={24} value={o.status} onChange={(e) => set('status')(e.target.value)} />
            </label>
          </div>
          <FileButton onFile={pick}>Foto profil dari galeri</FileButton>
          {o.messages.map((m, i) => (
            <fieldset key={m.id} className="space-y-2 rounded-2xl border border-(--line) p-3">
              <legend className="label px-1">Pesan {i + 1}</legend>
              <Segmented label="Dari" value={m.me ? 'me' : 'them'} onChange={(v) => change(m.id, 'me', v === 'me')} options={[['them', 'Dia'], ['me', 'Saya']]} />
              <textarea className="input min-h-16" aria-label={`Isi pesan ${i + 1}`} maxLength={240} value={m.text} onChange={(e) => change(m.id, 'text', e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <input className="input min-w-0" aria-label={`Jam pesan ${i + 1}`} maxLength={5} value={m.time} onChange={(e) => change(m.id, 'time', e.target.value)} />
                <button type="button" className="btn" onClick={() => remove(m.id)}>Hapus</button>
              </div>
            </fieldset>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn" disabled={o.messages.length >= MAX} onClick={() => add(false)}>+ Pesan dia</button>
            <button type="button" className="btn" disabled={o.messages.length >= MAX} onClick={() => add(true)}>+ Pesan saya</button>
          </div>
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
          <p className="text-xs text-(--muted)">Untuk konten hiburan. Latarnya bertanda “simulasi”.</p>
        </>
      }
      preview={<canvas ref={canvas} width={W} height={H} className="mx-auto block h-auto w-full max-w-[360px] rounded-xl" />}
    />
  );
}
