'use client';

import { useEffect, useRef, useState } from 'react';
import { renderChat, OUT_W, OUT_H } from '../lib/chat';
import { saveBlob, toBlob } from '../lib/files';
import { Slider, ToolLayout } from './ui';

export default function ChatTool() {
  const canvas = useRef(null);
  const [options, setOptions] = useState({ text: 'halo', time: '20:13', clock: '20:13', carrier: 'INDOSAT 5G', battery: 29 });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const set = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }));
  const input = (key) => (e) => set(key)(e.target.value);

  useEffect(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setOptions((o) => ({ ...o, time: hhmm, clock: hhmm }));
    const fonts = Promise.all(['400 24px Inter', '500 16px Inter', '600 20px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderChat(canvas.current, options);
  }, [options, ready]);

  const download = async () => saveBlob(await toBlob(canvas.current), 'chat-iphone.png');
  const share = async () => {
    setMessage('');
    try {
      const file = new File([await toBlob(canvas.current)], 'chat-iphone.png', { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download PNG.');
    }
  };

  return (
    <ToolLayout
      form={
        <>
          <label className="block">
            <span className="label">Isi pesan</span>
            <textarea className="input min-h-24" maxLength={240} value={options.text} onChange={input('text')} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="label">Jam di atas</span>
              <input className="input" maxLength={5} value={options.clock} onChange={input('clock')} />
            </label>
            <label className="block min-w-0">
              <span className="label">Jam pesan</span>
              <input className="input" maxLength={5} value={options.time} onChange={input('time')} />
            </label>
          </div>
          <label className="block">
            <span className="label">Nama operator</span>
            <input className="input" maxLength={18} value={options.carrier} onChange={input('carrier')} />
          </label>
          <Slider label="Baterai" value={options.battery} min={1} max={100} show={`${options.battery}%`} onChange={set('battery')} />
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan ke WhatsApp</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
          <p className="text-xs text-(--muted)">Stiker untuk seru-seruan, ada penanda “simulasi” di pojok kanan bawah. Bentuk emoji mengikuti HP kamu.</p>
        </>
      }
      preview={<canvas ref={canvas} width={OUT_W} height={OUT_H} className="mx-auto block h-auto w-full max-w-[360px] rounded-[1.4rem]" />}
    />
  );
}
