'use client';

import { useEffect, useRef, useState } from 'react';
import { renderLongPress, LP_W, LP_H } from '../lib/longpress';
import { saveBlob, toBlob } from '../lib/files';
import { ToolLayout } from './ui';

export default function ChatTool() {
  const canvas = useRef(null);
  const [options, setOptions] = useState({ text: 'udah lama ngilang, sekarang waktunya balik lagi', time: '21.38' });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const input = (key) => (e) => setOptions((o) => ({ ...o, [key]: e.target.value }));

  useEffect(() => {
    const now = new Date();
    setOptions((o) => ({ ...o, time: `${String(now.getHours()).padStart(2, '0')}.${String(now.getMinutes()).padStart(2, '0')}` }));
    const fonts = Promise.all(['400 26px Inter', '400 18px Inter'].map((f) => document.fonts.load(f).catch(() => {})));
    Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    renderLongPress(canvas.current, options);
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
            <textarea className="input min-h-24" maxLength={160} value={options.text} onChange={input('text')} />
          </label>
          <label className="block">
            <span className="label">Jam pesan</span>
            <input className="input" maxLength={5} value={options.time} onChange={input('time')} />
          </label>
          <button className="btn btn-primary" onClick={download}>Download PNG</button>
          <button className="btn w-full" onClick={share}>Bagikan ke WhatsApp</button>
          {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
          <p className="text-xs text-(--muted)">Untuk seru-seruan, ada penanda “simulasi” kecil di pojok kanan bawah. Bentuk emoji mengikuti HP kamu.</p>
        </>
      }
      preview={<canvas ref={canvas} width={LP_W} height={LP_H} className="mx-auto block h-auto w-full max-w-[360px] rounded-[1.4rem]" />}
    />
  );
}
