'use client';

import { useState } from 'react';
import { CircleAlert, ClipboardPaste, Download, Images, LoaderCircle, Music, Search } from 'lucide-react';
import { extractTikTokUrl } from '../lib/tiktok';
import { saveBlob } from '../lib/files';

const proxy = (url, name, inline) => `/api/download?${new URLSearchParams({ url, name, ...(inline ? { inline: '1' } : {}) })}`;

export default function TikTokTool() {
  const [link, setLink] = useState('');
  const [video, setVideo] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setLink(extractTikTokUrl(text) ?? text);
      setError('');
    } catch {
      setError('Clipboard tidak bisa dibaca. Tekan lama kolom lalu pilih Tempel.');
    }
  };

  const search = async (e) => {
    e.preventDefault();
    const url = extractTikTokUrl(link);
    setVideo(null);
    if (!url) return setError('Link tidak valid. Contoh: https://vt.tiktok.com/xxxx');
    setError('');
    setBusy('search');
    try {
      const res = await fetch('/api/download', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setVideo(data);
    } catch (err) {
      setError(err instanceof Error && err.message && !(err instanceof TypeError || err instanceof SyntaxError) ? err.message : 'Server tidak bisa dihubungi.');
    }
    setBusy('');
  };

  const grab = async (url, name) => {
    const res = await fetch(proxy(url, name));
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Unduhan gagal.');
    saveBlob(await res.blob(), name);
  };

  const download = async (key, url, name) => {
    setBusy(key);
    setError('');
    try {
      await grab(url, name);
    } catch (err) {
      setError(err.message || 'Unduhan gagal.');
    }
    setBusy('');
  };

  const slug = video ? `tiktok-${(video.username || 'video').replace(/[^\w.-]/g, '')}` : '';
  /* satu per satu dengan jeda, supaya browser HP tidak membuang sebagian file */
  const downloadAll = async () => {
    setBusy('all');
    setError('');
    const failed = [];
    for (const [i, url] of video.images.entries()) {
      setStep(i + 1);
      try {
        await grab(url, `${slug}-${i + 1}.jpg`);
      } catch {
        failed.push(i + 1);
      }
      await new Promise((done) => setTimeout(done, 700));
    }
    if (failed.length) setError(`Foto ${failed.join(', ')} gagal diunduh. Coba tombol satuannya.`);
    setBusy('');
  };
  const options = video
    ? [
        video.hd && ['hd', 'Download HD (No Watermark)', video.hd, `${slug}-hd.mp4`, Download],
        video.sd && ['sd', 'Download SD (No Watermark)', video.sd, `${slug}-sd.mp4`, Download],
        ...video.images.map((u, i) => [`img${i}`, `Download Foto ${i + 1}`, u, `${slug}-${i + 1}.jpg`, Download]),
        video.audio && ['audio', 'Download Audio (MP3)', video.audio, `${slug}.mp3`, Music],
      ].filter(Boolean)
    : [];

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <form onSubmit={search} className="card space-y-3 p-5">
        <label className="block">
          <span className="label">Link TikTok</span>
          <input className="input" inputMode="url" placeholder="https://www.tiktok.com/@user/video/..." value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        <button type="button" className="btn w-full" onClick={paste}><ClipboardPaste size={18} /> Tempel</button>
        <button className="btn btn-primary" disabled={!!busy || !link.trim()}>
          {busy === 'search' ? <LoaderCircle size={18} className="animate-spin" /> : <Search size={18} />}
          {busy === 'search' ? 'Mencari...' : 'Cari Video'}
        </button>
      </form>

      {error && (
        <p role="alert" className="flex gap-2 rounded-2xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-300">
          <CircleAlert size={18} className="flex-none" /> {error}
        </p>
      )}

      {video && (
        <article className="card space-y-3 p-5">
          {video.cover && <img src={proxy(video.cover, 'cover.jpg', true)} alt="Thumbnail video" className="mx-auto max-h-96 rounded-2xl" />}
          <h2 className="font-semibold break-words">{video.title}</h2>
          <p className="text-sm text-(--muted)">{video.author}{video.username && ` · @${video.username}`}</p>
          {video.images.length > 1 && (
            <button type="button" className="btn btn-primary" disabled={!!busy} onClick={downloadAll}>
              {busy === 'all' ? <LoaderCircle size={18} className="animate-spin" /> : <Images size={18} />}
              {busy === 'all' ? `Mengunduh ${step} dari ${video.images.length}...` : `Download Semua Foto (${video.images.length})`}
            </button>
          )}
          {options.map(([key, label, url, name, Icon]) => (
            <button key={key} className="btn btn-primary" disabled={!!busy} onClick={() => download(key, url, name)}>
              {busy === key ? <LoaderCircle size={18} className="animate-spin" /> : <Icon size={18} />}
              {busy === key ? 'Mengunduh...' : label}
            </button>
          ))}
        </article>
      )}
    </div>
  );
}
