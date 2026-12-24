'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import { drawFrame, processVideo } from '../lib/video';
import { saveBlob } from '../lib/files';
import { FileButton, Segmented, Slider, ToolLayout } from './ui';

export default function CapCutTool() {
  const canvas = useRef(null);
  const video = useRef(null);
  const start = useRef(null);
  const abort = useRef(null);
  const [source, setSource] = useState(null);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [rect, setRect] = useState({ x: 0.03, y: 0.03, w: 0.32, h: 0.07 });
  const [method, setMethod] = useState('fill');
  const [trimEnd, setTrimEnd] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [frameTick, setFrameTick] = useState(0);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const pick = (file) => {
    setError('');
    setResult(null);
    setDuration(0);
    setTime(0);
    setSource({ url: URL.createObjectURL(file), name: file.name.replace(/\.[^.]+$/, '') });
  };

  // Bebaskan memori saat video diganti atau halaman ditutup
  useEffect(() => () => source && URL.revokeObjectURL(source.url), [source]);
  useEffect(() => () => result && URL.revokeObjectURL(result.url), [result]);
  useEffect(() => () => abort.current?.abort(), []);

  // Pratinjau: satu frame + kotak area (kotak tidak ikut ke hasil)
  useEffect(() => {
    const v = video.current;
    if (!v || !duration || v.readyState < 2) return;
    const c = canvas.current;
    drawFrame(c, v, rect, showResult ? method : 'none');
    if (showResult) return;
    const ctx = c.getContext('2d');
    ctx.lineWidth = Math.max(3, c.width / 200);
    ctx.strokeStyle = '#ffe14d';
    ctx.fillStyle = 'rgba(255,225,77,.22)';
    ctx.fillRect(rect.x * c.width, rect.y * c.height, rect.w * c.width, rect.h * c.height);
    ctx.strokeRect(rect.x * c.width, rect.y * c.height, rect.w * c.width, rect.h * c.height);
  }, [rect, method, showResult, duration, frameTick]);

  const seek = (t) => {
    setTime(t);
    if (video.current) video.current.currentTime = t;
  };

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    const clamp = (n) => Math.min(1, Math.max(0, n));
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  };
  const onDown = (e) => {
    if (showResult || progress !== null) return;
    start.current = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (!start.current) return;
    const [x, y] = point(e);
    const [sx, sy] = start.current;
    if (Math.abs(x - sx) < 0.02 || Math.abs(y - sy) < 0.01) return;
    setRect({ x: Math.min(x, sx), y: Math.min(y, sy), w: Math.abs(x - sx), h: Math.abs(y - sy) });
  };
  const onUp = () => (start.current = null);

  const run = async () => {
    setError('');
    setResult(null);
    setProgress(0);
    abort.current = new AbortController();
    try {
      const out = await processVideo({ src: source.url, rect, method, trimEnd, onProgress: setProgress, signal: abort.current.signal });
      setResult({ ...out, url: URL.createObjectURL(out.blob) });
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message || 'Gagal memproses video.');
    }
    setProgress(null);
  };

  const busy = progress !== null;

  return (
    <ToolLayout
      form={
        <>
          {!busy && <FileButton primary accept="video/*" onFile={pick}>Pilih video dari galeri</FileButton>}
          {source && duration > 0 && (
            <>
              <p className="text-sm text-(--muted)">Gambar kotak tepat di atas watermark pada pratinjau.</p>
              <Slider label="Lihat detik ke" value={time} min={0} max={duration} step={0.1} show={time.toFixed(1)} onChange={seek} />
              <Segmented label="Cara menghapus" value={method} onChange={setMethod} options={[['fill', 'Isi halus'], ['blur', 'Blur'], ['crop', 'Potong tepi']]} />
              <button className="btn w-full" aria-pressed={showResult} onClick={() => setShowResult((s) => !s)}>
                {showResult ? 'Ubah area' : 'Lihat hasil'}
              </button>
              <Slider label="Potong penutup di akhir (detik)" value={trimEnd} min={0} max={Math.min(10, Math.floor(duration))} step={0.1} show={trimEnd.toFixed(1)} onChange={setTrimEnd} />
              {!busy && <button className="btn btn-primary" onClick={run}>Hapus watermark</button>}
              {busy && (
                <>
                  <p role="status" className="flex items-center gap-2 text-sm"><LoaderCircle size={18} className="animate-spin" /> Memproses {Math.round(progress * 100)}%. Biarkan layar menyala.</p>
                  <progress className="w-full" value={progress} max={1} />
                  <button className="btn w-full" onClick={() => abort.current.abort()}>Batalkan</button>
                </>
              )}
              {result && (
                <>
                  <video src={result.url} controls playsInline className="w-full rounded-2xl" />
                  {result.warning && <p className="text-sm text-(--muted)">{result.warning}</p>}
                  <button className="btn btn-primary" onClick={() => saveBlob(result.blob, `${source.name}-bersih.${result.ext}`)}>
                    <Download size={18} /> Download video ({result.ext.toUpperCase()})
                  </button>
                </>
              )}
            </>
          )}
          <p className="text-xs text-(--muted)">Untuk video buatanmu sendiri. Gratis dari CapCut: matikan “Add default ending” atau hapus klip penutup sebelum ekspor.</p>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </>
      }
      preview={
        <>
          {!duration && <p className="py-16 text-center text-(--muted)">Belum ada video.</p>}
          {source && (
            <video
              ref={video}
              key={source.url}
              src={source.url}
              muted
              playsInline
              preload="auto"
              className="hidden"
              onLoadedData={(e) => {
                setDuration(e.currentTarget.duration);
                e.currentTarget.currentTime = 0.05;
              }}
              onSeeked={() => setFrameTick((n) => n + 1)}
              onError={() => setError('Video tidak bisa dibaca. Coba format MP4.')}
            />
          )}
          <canvas ref={canvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className={`mx-auto max-h-[65vh] max-w-full touch-none cursor-crosshair rounded-xl ${duration ? 'block' : 'hidden'}`} />
        </>
      }
    />
  );
}
