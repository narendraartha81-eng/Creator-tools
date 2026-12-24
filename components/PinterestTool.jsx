'use client';

import { useState } from 'react';
import { CircleAlert, ClipboardPaste, Download, LoaderCircle, Search } from 'lucide-react';
import { extractPinUrl } from '../lib/pinterest';
import { saveBlob } from '../lib/files';

const proxy = (url, name, inline) => `/api/download?${new URLSearchParams({ url, name, ...(inline ? { inline: '1' } : {}) })}`;

export default function PinterestTool() {
  const [link, setLink] = useState('');
  const [pin, setPin] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setLink(extractPinUrl(text) ?? text);
      setError('');
    } catch {
      setError('Clipboard tidak bisa dibaca. Tekan lama kolom lalu pilih Tempel.');
    }
  };

  const search = async (e) => {
    e.preventDefault();
    const url = extractPinUrl(link);
    setPin(null);
    if (!url) return setError('Link tidak valid. Contoh: https://pin.it/xxxx');
    setError('');
    setBusy('search');
    try {
      const res = await fetch('/api/pinterest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) setError(data?.error || 'Server tidak bisa dihubungi.');
      else setPin(data);
    } catch {
      setError('Server tidak bisa dihubungi.');
    }
    setBusy('');
  };

  const download = async (key, url, name) => {
    setBusy(key);
    setError('');
    try {
      const res = await fetch(proxy(url, name));
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Unduhan gagal.');
      saveBlob(await res.blob(), name);
    } catch (err) {
      setError(err.message || 'Unduhan gagal.');
    }
    setBusy('');
  };

  const ext = pin?.image?.split('.').pop() || 'jpg';
  const options = pin
    ? [pin.video && ['video', 'Download Video (MP4)', pin.video, 'pinterest.mp4'], pin.image && ['image', pin.video ? 'Download Cover' : 'Download Foto', pin.image, `pinterest.${ext}`]].filter(Boolean)
    : [];

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <form onSubmit={search} className="card space-y-3 p-5">
        <label className="block">
          <span className="label">Link pin Pinterest</span>
          <input className="input" inputMode="url" placeholder="https://pin.it/..." value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        <button type="button" className="btn w-full" onClick={paste}><ClipboardPaste size={18} /> Tempel</button>
        <button className="btn btn-primary" disabled={!!busy || !link.trim()}>
          {busy === 'search' ? <LoaderCircle size={18} className="animate-spin" /> : <Search size={18} />}
          {busy === 'search' ? 'Mencari...' : 'Cari Pin'}
        </button>
      </form>

      {error && (
        <p role="alert" className="flex gap-2 rounded-2xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-300">
          <CircleAlert size={18} className="flex-none" /> {error}
        </p>
      )}

      {pin && (
        <article className="card space-y-3 p-5">
          {pin.cover && <img src={proxy(pin.cover, 'cover.jpg', true)} alt="Pratinjau pin" className="mx-auto max-h-96 rounded-2xl" />}
          <h2 className="font-semibold break-words">{pin.title}</h2>
          {options.map(([key, label, url, name]) => (
            <button key={key} className="btn btn-primary" disabled={!!busy} onClick={() => download(key, url, name)}>
              {busy === key ? <LoaderCircle size={18} className="animate-spin" /> : <Download size={18} />}
              {busy === key ? 'Mengunduh...' : label}
            </button>
          ))}
        </article>
      )}
    </div>
  );
}
