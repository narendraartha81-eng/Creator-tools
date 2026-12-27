/* Ambil suara dari video lalu ubah ke MP3, semuanya di HP pengguna */
const SOURCES = [
  '/vendor/lame.min.js',
  'https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js',
];

function addScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = resolve;
    el.onerror = () => {
      el.remove();
      reject(new Error('load'));
    };
    document.head.appendChild(el);
  });
}

/* Pustaka LAME (LGPL) hanya diunduh saat fitur ini dipakai */
async function loadEncoder() {
  for (const src of SOURCES) {
    if (window.lamejs?.Mp3Encoder) break;
    await addScript(src).catch(() => {});
  }
  return window.lamejs?.Mp3Encoder ? window.lamejs : null;
}

export async function readAudio(file) {
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  try {
    return await new Context(2, 1, 44100).decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('Suaranya tidak bisa dibaca. Pastikan videonya MP4 dan ada suaranya.');
  }
}

function toInt16(samples) {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

/* Mengembalikan null kalau pustaka MP3 gagal dimuat */
export async function toMp3(audio, kbps, onProgress) {
  const lame = await loadEncoder();
  if (!lame) return null;
  const channels = Math.min(2, audio.numberOfChannels);
  const encoder = new lame.Mp3Encoder(channels, audio.sampleRate, kbps);
  const left = toInt16(audio.getChannelData(0));
  const right = channels > 1 ? toInt16(audio.getChannelData(1)) : null;
  const parts = [];
  const size = 1152;
  for (let i = 0; i < left.length; i += size) {
    const l = left.subarray(i, i + size);
    const chunk = right ? encoder.encodeBuffer(l, right.subarray(i, i + size)) : encoder.encodeBuffer(l);
    if (chunk.length) parts.push(new Uint8Array(chunk));
    if (i % (size * 150) === 0) {
      onProgress(i / left.length);
      await new Promise((r) => setTimeout(r));
    }
  }
  const tail = encoder.flush();
  if (tail.length) parts.push(new Uint8Array(tail));
  return new Blob(parts, { type: 'audio/mpeg' });
}

export function toWav(audio) {
  const channels = Math.min(2, audio.numberOfChannels);
  const data = Array.from({ length: channels }, (_, c) => toInt16(audio.getChannelData(c)));
  const bytes = audio.length * channels * 2;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at, s) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, audio.sampleRate, true);
  view.setUint32(28, audio.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, bytes, true);
  let at = 44;
  for (let i = 0; i < audio.length; i++) for (let c = 0; c < channels; c++, at += 2) view.setInt16(at, data[c][i], true);
  return new Blob([view], { type: 'audio/wav' });
}
