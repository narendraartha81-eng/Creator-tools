'use client';

import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { readAudio, toMp3, toWav } from '../lib/mp3';
import { saveBlob } from '../lib/files';
import { FileButton, Segmented } from './ui';

const LIMIT = 300 * 1024 * 1024;

export default function Mp3Tool() {
  const [file, setFile] = useState(null);
  const [kbps, setKbps] = useState(192);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const busy = progress !== null;

  useEffect(() => () => result && URL.revokeObjectURL(result.url), [result]);

  const pick = (next) => {
    setResult(null);
    setMessage('');
    if (next.size > LIMIT) return setMessage('Videonya terlalu besar (maksimal 300 MB).');
    setFile(next);
  };

  const convert = async () => {
    setResult(null);
    setMessage('');
    setProgress(0);
    try {
      const audio = await readAudio(file);
      const mp3 = await toMp3(audio, kbps, setProgress);
      const blob = mp3 || toWav(audio);
      const name = `${file.name.replace(/\.[^.]+$/, '')}.${mp3 ? 'mp3' : 'wav'}`;
      setResult({ blob, name, url: URL.createObjectURL(blob) });
      if (!mp3) setMessage('Pengubah MP3 gagal dimuat (cek internet). Sementara ini hasilnya WAV.');
    } catch (e) {
      setMessage(e.message || 'Gagal mengubah. Coba video yang lebih pendek.');
    }
    setProgress(null);
  };

  return (
    <div className="card mx-auto max-w-xl space-y-4 p-4">
      <FileButton primary={!file} accept="video/*,audio/*" onFile={pick}>{file ? 'Ganti video' : 'Pilih video dari galeri'}</FileButton>
      {file && (
        <>
          <p className="text-sm break-all text-(--muted)">{file.name} · {(file.size / 1048576).toFixed(1)} MB</p>
          <Segmented label="Kualitas (kbps)" value={kbps} onChange={setKbps} options={[[128, '128'], [192, '192'], [320, '320']]} />
          <button className="btn btn-primary" disabled={busy} onClick={convert}>
            {busy && <LoaderCircle size={18} className="animate-spin" />}
            {busy ? `Mengubah ${Math.round(progress * 100)}%` : 'Ubah ke MP3'}
          </button>
        </>
      )}
      {result && (
        <>
          <audio src={result.url} controls className="w-full" />
          <button className="btn btn-primary" onClick={() => saveBlob(result.blob, result.name)}>Download {result.name.split('.').pop().toUpperCase()}</button>
        </>
      )}
      {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
    </div>
  );
}
