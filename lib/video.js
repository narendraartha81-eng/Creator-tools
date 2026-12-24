/* Semua diproses di perangkat: video diputar, digambar ulang ke kanvas, lalu direkam. */
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

export function outputArea(videoWidth, videoHeight, rect, method) {
  let sy = 0;
  let sh = videoHeight;
  if (method === 'crop') {
    // Buang strip atas atau bawah yang berisi watermark
    if (rect.y + rect.h / 2 < 0.5) {
      sy = Math.min(rect.y + rect.h, 0.45) * videoHeight;
      sh = videoHeight - sy;
    } else sh = Math.max(rect.y, 0.55) * videoHeight;
  }
  const scale = Math.min(1, 1920 / Math.max(videoWidth, sh));
  return { sy, sh, width: even(videoWidth * scale), height: even(sh * scale) };
}

const helper = () => document.createElement('canvas');
let small, patch;

function cover(ctx, rect, method) {
  const { width: W, height: H } = ctx.canvas;
  const x = Math.round(rect.x * W);
  const y = Math.round(rect.y * H);
  const w = Math.max(2, Math.min(W - x, Math.round(rect.w * W)));
  const h = Math.max(2, Math.min(H - y, Math.round(rect.h * H)));

  if (method === 'blur') {
    small ??= helper();
    small.width = 10;
    small.height = Math.max(2, Math.round((10 * h) / w));
    small.getContext('2d').drawImage(ctx.canvas, x, y, w, h, 0, 0, small.width, small.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, x, y, w, h);
    return;
  }
  // "Isi halus": campuran warna dari tepi atas dan bawah area
  const top = y >= 2 ? y - 2 : null;
  const bottom = y + h + 2 <= H ? y + h + 1 : null;
  if (top === null && bottom === null) return;
  patch ??= helper();
  patch.width = w;
  patch.height = h;
  const p = patch.getContext('2d');
  p.drawImage(ctx.canvas, x, bottom ?? top, w, 1, 0, 0, w, h);
  if (top !== null && bottom !== null) {
    const fade = p.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, '#000');
    p.globalCompositeOperation = 'destination-in';
    p.fillStyle = fade;
    p.fillRect(0, 0, w, h);
    ctx.drawImage(ctx.canvas, x, top, w, 1, x, y, w, h);
  }
  ctx.drawImage(patch, x, y);
}

export function drawFrame(canvas, video, rect, method) {
  const area = outputArea(video.videoWidth, video.videoHeight, rect, method);
  if (canvas.width !== area.width) canvas.width = area.width;
  if (canvas.height !== area.height) canvas.height = area.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, area.sy, video.videoWidth, area.sh, 0, 0, area.width, area.height);
  if (method !== 'crop' && method !== 'none') cover(ctx, rect, method);
}

export function pickMime() {
  const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  return types.find((t) => window.MediaRecorder?.isTypeSupported(t));
}

export async function processVideo({ src, rect, method, trimEnd, onProgress, signal }) {
  const mime = pickMime();
  if (!mime || !HTMLCanvasElement.prototype.captureStream) throw new Error('Browser ini belum bisa merekam video. Pakai Chrome terbaru.');

  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';
  video.src = src;
  await new Promise((resolve, reject) => {
    video.onloadeddata = resolve;
    video.onerror = () => reject(new Error('Video tidak bisa dibaca.'));
  });
  const end = video.duration - trimEnd;
  if (!(end > 0.5)) throw new Error('Potongan akhir terlalu panjang untuk video ini.');

  const canvas = helper();
  drawFrame(canvas, video, rect, method);
  const stream = canvas.captureStream(30);

  // Suara dialirkan ke rekaman saja (tidak terdengar di speaker)
  let audio;
  let warning = '';
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    const destination = audio.createMediaStreamDestination();
    audio.createMediaElementSource(video).connect(destination);
    await audio.resume();
    destination.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch {
    warning = 'Suara tidak bisa disertakan di browser ini.';
  }

  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  let frame;
  let onVisibility;
  let onAbort;
  try {
    await new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = () => reject(new Error('Perekaman gagal. Coba video yang lebih pendek.'));
      onAbort = () => reject(new DOMException('Dibatalkan', 'AbortError'));
      signal?.addEventListener('abort', onAbort);
      const tick = () => {
        if (video.ended || video.currentTime >= end) {
          if (recorder.state !== 'inactive') recorder.stop();
          return;
        }
        drawFrame(canvas, video, rect, method);
        onProgress?.(video.currentTime / end);
        frame = requestAnimationFrame(tick);
      };
      // Jeda saat layar mati / pindah aplikasi agar hasil tidak putus-putus
      onVisibility = () => {
        if (document.hidden) {
          video.pause();
          if (recorder.state === 'recording') recorder.pause();
        } else {
          if (recorder.state === 'paused') recorder.resume();
          video.play().catch(reject);
        }
      };
      document.addEventListener('visibilitychange', onVisibility);
      video.play().then(() => {
        recorder.start(500);
        tick();
      }, reject);
    });
  } finally {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', onVisibility);
    signal?.removeEventListener('abort', onAbort);
    video.pause();
    stream.getTracks().forEach((t) => t.stop());
    audio?.close();
  }
  const type = mime.split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type === 'video/mp4' ? 'mp4' : 'webm', warning };
}
