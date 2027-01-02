'use client';

/* Design QRIS dan Design Testimoni: gambar template (tulisan lama sudah dihapus),
   foto dari galeri dimasukkan ke bingkainya, lalu tulisannya digambar ulang. */
import { useEffect, useRef, useState } from 'react';
import { saveBlob, toBlob, loadImage } from '../lib/files';
import { HEAVY, POSTER, TALL, BUBBLE, SCRIPT, up, gradient, words, bubble, drawCrop, qrCard, loadFonts } from '../lib/draw';
import { loadLogoFonts } from '../lib/logos';
import Cropper, { FULL, toCanvas } from './Cropper';
import QrisCustom from './QrisCustom';
import { FileButton, Segmented, ToolLayout } from './ui';

/* gaya kuas: huruf miring, huruf awal tiap kata lebih besar, ada goresan kering */
function brush(ctx, text, { cx, cy, cap, width, colors, outline }) {
  if (!text) return;
  const pad = 40;
  const layer = document.createElement('canvas');
  layer.width = width + pad * 2;
  layer.height = cap * 2.4;
  const c = layer.getContext('2d');
  c.font = `400 200px ${POSTER}`;
  const size = cap / ((c.measureText('H').actualBoundingBoxAscent || 145) / 200);
  const letters = [...up(text)].map((ch, i, all) => {
    const big = i === 0 || all[i - 1] === ' ' ? 1.3 : 1;
    c.font = `400 ${size * big}px ${POSTER}`;
    return { ch, big, w: c.measureText(ch).width, lift: [0, -5, 3, -2, 4, -3][i % 6] };
  });
  const total = letters.reduce((n, l) => n + l.w + 3, 0);
  const sx = Math.min(1.08, (width - cap * 0.3) / total);
  const base = cap * 1.75;
  const paint = (draw) => {
    c.save();
    c.translate(layer.width / 2 - (total * sx) / 2 - cap * 0.1, base);
    c.transform(sx, 0, -0.26, 1, 0, 0);
    let x = 0;
    letters.forEach((l) => {
      c.font = `400 ${size * l.big}px ${POSTER}`;
      draw(l.ch, x, l.lift);
      x += l.w + 3;
    });
    c.restore();
  };
  c.fillStyle = gradient(c, base - cap, base, colors);
  paint((ch, x, y) => c.fillText(ch, x, y));
  /* goresan kuas */
  c.globalCompositeOperation = 'destination-out';
  c.lineCap = 'round';
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * layer.width;
    const y = base - cap * 1.2 + rand() * cap * 1.3;
    const len = 12 + rand() * 46;
    c.lineWidth = 0.6 + rand() * 1.8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len, y - len * 0.42);
    c.stroke();
  }
  /* garis tepi putih di belakang huruf */
  c.globalCompositeOperation = 'destination-over';
  c.strokeStyle = outline;
  c.lineWidth = 17;
  c.lineJoin = 'round';
  paint((ch, x, y) => c.strokeText(ch, x, y));
  ctx.drawImage(layer, cx - layer.width / 2, cy - base + cap / 2);
}

/* foto masuk kotak; "penuh" memotong tepi, "utuh" menampilkan semua dengan latar buram */
function place(ctx, photo, [x, y, w, h], mode) {
  const { src, crop } = photo;
  const ratio = (src.width * crop.w) / (src.height * crop.h) / (w / h);
  const cover = mode === 'penuh' || (mode === 'auto' && ratio > 0.75 && ratio < 1.34);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (!cover) {
    const tiny = document.createElement('canvas');
    tiny.width = 24;
    tiny.height = Math.round((24 * h) / w) || 1;
    drawCrop(tiny.getContext('2d'), photo, 12, tiny.height / 2, tiny.width, tiny.height, Math.max);
    if ('filter' in ctx) ctx.filter = 'blur(18px)';
    ctx.drawImage(tiny, x - 30, y - 30, w + 60, h + 60);
    if ('filter' in ctx) ctx.filter = 'none';
    ctx.fillStyle = 'rgba(8,10,18,.45)';
    ctx.fillRect(x, y, w, h);
  }
  drawCrop(ctx, photo, x + w / 2, y + h / 2, w, h, cover ? Math.max : Math.min);
  ctx.restore();
}

function emptySlot(ctx, [x, y, w, h], label) {
  ctx.fillStyle = '#e4e6ea';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#8a8f99';
  ctx.font = `800 ${Math.min(26, w / 9)}px ${HEAVY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2);
  ctx.textAlign = 'left';
}

/* muat template dan font sebelum menggambar */
function useAssets(files) {
  const [state, setState] = useState({ key: '', images: null });
  const key = files.join(',');
  useEffect(() => {
    let active = true;
    const fonts = Promise.all([loadFonts(), loadLogoFonts()]);
    const images = key.split(',').map(
      (name) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = `/desain/${name}.webp`;
        })
    );
    Promise.all([Promise.all(images), fonts])
      .then(([list]) => active && setState({ key, images: list }))
      .catch(() => active && setState({ key, images: null, error: true }));
    return () => {
      active = false;
    };
  }, [key]);
  return state.key === key ? state : { images: null };
}

function Picker({ label, list, value, onChange }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {list.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-label={d.name}
            aria-pressed={value === d.id}
            onClick={() => onChange(d.id)}
            className={`shrink-0 rounded-xl border-2 p-0.5 ${value === d.id ? 'border-(--glow)' : 'border-transparent'}`}
          >
            <img src={`/desain/thumb-${d.id}.webp`} alt="" className="h-24 w-auto rounded-lg" />
          </button>
        ))}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, max = 24 }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Preview({ canvas, ready, error, file }) {
  const [message, setMessage] = useState('');
  const download = async () => {
    try {
      saveBlob(await toBlob(canvas.current), file);
      setMessage('');
    } catch (e) {
      setMessage(e.message);
    }
  };
  return (
    <div className="space-y-3">
      <canvas ref={canvas} className="mx-auto block h-auto max-h-[75vh] w-auto max-w-full rounded-xl bg-black/20" />
      {(error || message) && <p className="text-sm text-red-400">{error ? 'Template gagal dimuat. Muat ulang halaman.' : message}</p>}
      <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={download}>
        Download
      </button>
    </div>
  );
}

function usePhotos(count) {
  const [photos, setPhotos] = useState(Array(count).fill(null));
  const [message, setMessage] = useState('');
  const change = (i, photo) => setPhotos((list) => list.map((p, n) => (n === i ? photo : p)));
  const pick = async (i, file) => {
    try {
      change(i, { src: toCanvas(await loadImage(file)), crop: FULL });
      setMessage('');
    } catch (e) {
      setMessage(e.message);
    }
  };
  return { photos, pick, change, message };
}

/* ---------- QRIS ---------- */
const rh = (id, name, top, bottom, colors, edge, center, note, front, pay = [690, 850]) => ({ id, name, size: 1254, scale: 1, title: { top, bottom, colors, edge }, box: [...center, 380], note, pay, front });
const QRIS = [
  rh('q1', 'Biru', 58, 298, ['#e4efff', '#eef6ff', '#a9c9f8', '#8fb8fa'], '#0a1c5c', [958, 655], [963, 958]),
  rh('q2', 'Merah', 58, 298, ['#f6e9f4', '#ece3ec', '#d6ced8', '#bda4c4'], '#2a0520', [959, 655], [959, 963], 'q2f'),
  rh('q3', 'Ungu', 58, 298, ['#e9e4ee', '#f4f1f7', '#d2ccd9', '#c6bfd2'], '#1c0638', [958, 642], [962, 954]),
  rh('q4', 'Hijau', 50, 276, ['#ffffff', '#f3fdf3', '#d6f6da', '#b2eebd'], '#03300f', [958, 621], [956, 956], 'q4f', [915, 590]),
  { id: 'q5', name: 'Scan biru', size: 736, scale: 2, box: [469, 347, 252] },
  /* tulisan nama toko digambar ulang di tempat nama aslinya */
  { id: 'q6', name: 'Scan me cokelat', size: 736, scale: 1.6, box: [202, 333, 290, -0.6], fields: ['store', 'tagline'] },
  { id: 'q7', name: 'Scan here oranye', size: 736, scale: 1.6, box: [196, 355, 262, -6.6], fields: ['store'] },
  { id: 'q8', name: 'Scan here pink', size: 736, scale: 1.6, box: [465, 293, 336], fields: ['store'] },
  { id: 'q9', name: 'Scan here abu', size: 736, scale: 1.6, box: [264, 478, 396] },
  { id: 'q10', name: 'Payment biru', size: 736, height: 920, scale: 1.6, box: [232, 474, 400] },
  { id: 'q11', name: 'Scan here merah', size: 736, scale: 1.6, box: [534, 467, 300, 8], fields: ['store'] },
];

function storeText(ctx, id, store, tagline) {
  if (id === 'q6') {
    bubble(ctx, store, { x: 308, y: 634, cap: 66, width: 420, fill: ['#d3ab8c', '#96664a'], outer: '#8a5a40' });
    bubble(ctx, tagline, { x: 310, y: 696, cap: 26, width: 430, fill: ['#a9744f', '#a9744f'], outer: '#a9744f', font: SCRIPT, weight: 400, thick: 0.8 });
  }
  if (id === 'q7') {
    words(ctx, 'Jangan lupa kirim bukti', { font: HEAVY, weight: 800, x: 219, top: 535, cap: 14, width: 244, fill: '#d94f08' });
    words(ctx, 'setelah transfer ya!', { font: HEAVY, weight: 800, x: 223, top: 563, cap: 14, width: 244, fill: '#d94f08' });
    bubble(ctx, store, { x: 466, y: 646, cap: 74, width: 500, fill: ['#ffb866', '#f4600c'], outer: '#b93d06', angle: -2 });
  }
  if (id === 'q8') {
    const [first, ...rest] = store.trim().split(/\s+/);
    const style = { width: 240, fill: ['#ffdce9', '#ef8db5'], outer: '#d96f9b', angle: -3 };
    bubble(ctx, first, { ...style, x: 142, y: rest.length ? 450 : 500, cap: 74 });
    bubble(ctx, rest.join(' '), { ...style, x: 152, y: 545, cap: 66 });
  }
  if (id === 'q11') words(ctx, store, { font: BUBBLE, weight: 700, x: 272, top: 642, cap: 25, width: 200, fill: '#7c1f28' });
}

/* semua tulisan yang bisa diganti; front = lapisan yang menimpa judul */
function paintText(ctx, design, { store, tagline, wa, ig, pay }, front) {
  const t = design.title;
  if (t) {
    const cap = t.bottom - t.top;
    words(ctx, up(store), { font: TALL, weight: 700, x: 627, top: t.top, cap, width: 1150, squeeze: 0.74, fill: gradient(ctx, t.top, t.bottom, t.colors), stroke: t.edge, line: 10, shadow: 'rgba(0,0,0,.75)' });
    if (front) ctx.drawImage(front, 0, 0);
    const [nx, ny] = design.note;
    const body = { font: 'Roboto, Arial, sans-serif', weight: 500, x: nx, cap: 19, width: 468, fill: '#fff' };
    words(ctx, 'TULIS NAMAMU DI KETERANGAN', { font: TALL, weight: 700, x: nx, top: ny + 6, cap: 33, width: 468, squeeze: 0.95, fill: '#f4f4fa' });
    words(ctx, 'Lalu kirim screenshot bukti bayar', { ...body, top: ny + 62 });
    words(ctx, 'untuk dicek.', { ...body, top: ny + 94 });
    const list = pay.split(',').map((p) => p.trim()).filter(Boolean).join('   |   ');
    words(ctx, list, { font: HEAVY, weight: 800, x: design.pay[0], top: 1167, cap: 29, width: design.pay[1], fill: '#fff', shadow: 'rgba(0,0,0,.8)' });
  } else if (design.id === 'q5') {
    const text = { font: HEAVY, weight: 800, top: 662, cap: 23, align: 'left', fill: '#10162b', stroke: '#fff', line: 6 };
    words(ctx, wa, { ...text, x: 358, width: 150 });
    words(ctx, ig, { ...text, x: 567, width: 158 });
  } else {
    storeText(ctx, design.id, store, tagline);
  }
}

export function QrisTool() {
  const [mode, setMode] = useState('jadi');
  const [tagline, setTagline] = useState('safe and trusted');
  const [id, setId] = useState('q1');
  const [store, setStore] = useState('Nama Toko Kamu');
  const [wa, setWa] = useState('whatsapp');
  const [ig, setIg] = useState('instagram');
  const [pay, setPay] = useState('DANA, GoPay, OVO, Transfer Bank');
  const { photos: [photo], pick, change, message } = usePhotos(1);
  const design = QRIS.find((d) => d.id === id);
  const own = mode === 'sendiri';
  const files = own ? [`${id}-latar`, ...(design.title ? [] : [`${id}-atas`])] : design.front ? [id, design.front] : [id];
  const { images, error } = useAssets(files);
  const canvas = useRef(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el || own) return;
    el.width = design.size * design.scale;
    el.height = (design.height || design.size) * design.scale;
    if (!images) return;
    const ctx = el.getContext('2d');
    ctx.scale(design.scale, design.scale);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(images[0], 0, 0);

    paintText(ctx, design, { store, tagline, wa, ig, pay }, images[1]);

    qrCard(ctx, photo, design.box);
  }, [images, design, store, tagline, wa, ig, pay, photo, mode]);

  const tabs = <Segmented options={[['jadi', 'Design jadi'], ['sendiri', 'Buat sendiri']]} value={mode} onChange={setMode} />;
  const qrControls = (
    <>
      <FileButton primary onFile={(f) => pick(0, f)}>
        {photo ? 'Ganti foto QRIS' : 'Pilih foto QRIS'}
      </FileButton>
      {message && <p className="text-sm text-red-400">{message}</p>}
      {photo && (
        <>
          <p className="text-sm opacity-70">Tarik sudutnya sampai pas di kode QR, seperti potong foto di galeri.</p>
          <Cropper src={photo.src} crop={photo.crop} onChange={(p) => change(0, p)} />
        </>
      )}
      <p className="text-sm opacity-70">Setelah diunduh, coba scan dulu sebelum dibagikan.</p>
    </>
  );
  const picker = <Picker label="Pilih design" list={QRIS} value={id} onChange={setId} />;
  const fields = (
    <>
      {design.title && (
        <>
          <Field label="Nama toko / JB" value={store} onChange={setStore} />
          <Field label="Pembayaran (pisahkan pakai koma)" value={pay} onChange={setPay} max={60} />
        </>
      )}
      {design.id === 'q5' && (
        <>
          <Field label="Teks WhatsApp" value={wa} onChange={setWa} />
          <Field label="Teks Instagram" value={ig} onChange={setIg} />
        </>
      )}
      {design.fields?.includes('store') && <Field label="Nama toko / JB" value={store} onChange={setStore} max={20} />}
      {design.fields?.includes('tagline') && <Field label="Tulisan kecil" value={tagline} onChange={setTagline} max={28} />}
    </>
  );
  if (own) {
    return (
      <QrisCustom
        design={design}
        images={images}
        error={error}
        paintText={(ctx) => paintText(ctx, design, { store, tagline, wa, ig, pay })}
        textKey={[store, tagline, wa, ig, pay].join('|')}
        qr={photo}
        head={
          <>
            {tabs}
            {picker}
          </>
        }
        fields={fields}
        qrControls={<div className="space-y-4">{qrControls}</div>}
      />
    );
  }
  return (
    <ToolLayout
      form={
        <>
          {tabs}
          {picker}
          {fields}
          {qrControls}
        </>
      }
      preview={<Preview canvas={canvas} ready={Boolean(images && photo)} error={error} file={`design-qris-${id}.png`} />}
    />
  );
}

/* ---------- Testimoni ---------- */
const TESTI = [
  {
    id: 't1',
    name: 'Testimoni anime',
    w: 736,
    h: 1308,
    slots: [[15, 510, 201, 431], [248, 516, 199, 426], [23, 979, 407, 189]],
    labels: ['Foto HP kiri', 'Foto HP kanan', 'Foto HP bawah'],
    fields: [['store', 'Nama toko'], ['title', 'Judul'], ['bottom', 'Tulisan bawah']],
    start: { title: 'Testimoni by', bottom: 'Spek akun' },
  },
  {
    id: 't2',
    name: 'Testimoni biru',
    w: 736,
    h: 1308,
    slots: [[26, 376, 314, 660], [398, 374, 316, 660]],
    labels: ['Foto kiri', 'Foto kanan'],
    fields: [['store', 'Nama toko'], ['title', 'Judul'], ['bottom', 'Tulisan bawah'], ['tiktok', 'Username TikTok'], ['wa', 'No WhatsApp']],
    start: { title: 'Testimonial', bottom: 'TRX all game' },
  },
  {
    id: 't3',
    name: 'Stock merah',
    w: 735,
    h: 1308,
    slots: [[121, 344, 378, 805]],
    labels: ['Foto di HP'],
    fields: [['store', 'Nama toko'], ['wa', 'No WhatsApp'], ['igml', 'Instagram JB MLBB'], ['igff', 'Instagram JB FF']],
    start: {},
  },
  {
    id: 't4',
    name: 'Grid biru',
    w: 736,
    h: 920,
    slots: [[52, 268, 308, 548], [376, 268, 308, 548]],
    labels: ['Foto kiri', 'Foto kanan'],
    fields: [['store', 'Nama toko'], ['title', 'Judul'], ['bottom', 'Tulisan bawah'], ['wa', 'No WhatsApp'], ['tiktok', 'Username TikTok']],
    start: { title: 'Testimoni', bottom: 'Trusted seller' },
  },
  {
    id: 't5',
    name: 'Toska market',
    w: 736,
    h: 920,
    slots: [[52, 268, 308, 548], [376, 268, 308, 548]],
    labels: ['Foto kiri', 'Foto kanan'],
    fields: [['store', 'Nama toko'], ['title', 'Judul'], ['bottom', 'Tulisan bawah'], ['wa', 'No WhatsApp'], ['tiktok', 'Username TikTok']],
    start: { title: 'Testimoni', bottom: 'Fast respon' },
  },
  {
    id: 't6',
    name: 'Hitam silver',
    w: 736,
    h: 1308,
    slots: [[36, 370, 316, 700], [384, 370, 316, 700]],
    labels: ['Foto kiri', 'Foto kanan'],
    fields: [['store', 'Nama toko'], ['title', 'Judul'], ['bottom', 'Tulisan bawah']],
    start: { title: 'Testimoni present', bottom: 'Thanks for order!' },
  },
  {
    id: 't7',
    name: 'Monokrom',
    w: 736,
    h: 920,
    slots: [[52, 300, 306, 500], [378, 300, 306, 500]],
    labels: ['Foto kiri', 'Foto kanan'],
    fields: [['store', 'Nama toko'], ['title', 'Judul'], ['bottom', 'Tulisan bawah'], ['wa', 'No WhatsApp'], ['tiktok', 'Username TikTok']],
    start: { title: 'Testimoni', bottom: 'Thank you for trusting us' },
  },
];

const BASE = { store: 'Nama Toko', tiktok: '@namakamu', wa: '08xxxxxxxxxx', igml: '@namakamu.mlbb', igff: '@namakamu.ff' };

/* huruf tebal berlapis: bayangan 3D, garis tepi, lalu isi */
function solid(ctx, text, opt, side, deep = 8) {
  for (let i = deep; i > 0; i -= 1) words(ctx, text, { ...opt, top: opt.top + i, fill: side, stroke: side, line: opt.line });
  words(ctx, text, opt);
}

function frameText(ctx, id, v) {
  const head = { font: POSTER, x: 368, width: 600, squeeze: 1.15 };
  const small = { font: HEAVY, weight: 800, cap: 17, align: 'left' };
  if (id === 't4') {
    const white = { ...head, fill: '#fff', stroke: '#06225f', line: 14 };
    solid(ctx, up(v.title), { ...white, top: 56, cap: 70 }, '#06225f');
    solid(ctx, up(v.store), { ...white, top: 148, cap: 78 }, '#06225f');
    words(ctx, up(v.bottom), { font: HEAVY, weight: 800, x: 368, top: 824, cap: 13, width: 400, fill: '#fff' });
    words(ctx, v.wa, { ...small, x: 100, top: 863, width: 230, fill: '#06225f' });
    words(ctx, v.tiktok, { ...small, x: 440, top: 863, width: 240, fill: '#06225f' });
  }
  if (id === 't5') {
    solid(ctx, up(v.title), { ...head, top: 66, cap: 52, fill: '#fff', stroke: '#004a4c', line: 11 }, '#004a4c', 6);
    solid(ctx, up(v.store), { ...head, top: 140, cap: 76, fill: gradient(ctx, 140, 216, ['#fff36b', '#ff9e0a']), stroke: '#004a4c', line: 13 }, '#004a4c');
    words(ctx, up(v.bottom), { font: HEAVY, weight: 800, x: 368, top: 824, cap: 13, width: 400, fill: '#fff' });
    words(ctx, v.wa, { ...small, x: 106, top: 861, width: 240, fill: '#004a4c' });
    words(ctx, v.tiktok, { ...small, x: 436, top: 861, width: 230, fill: '#004a4c' });
  }
  if (id === 't6') {
    words(ctx, `-${up(v.title)}-`, { ...head, top: 58, cap: 34, fill: '#fff' });
    solid(ctx, v.store, { font: 'LogoKuas', x: 368, top: 176, cap: 100, width: 520, squeeze: 1.1, fill: gradient(ctx, 176, 276, ['#ffffff', '#f1f1f1', '#8d8d93', '#ffffff']), stroke: '#0a0a0a', line: 14 }, '#6b6b70', 7);
    words(ctx, up(v.bottom), { ...head, top: 1168, cap: 52, fill: '#fff' });
  }
  if (id === 't7') {
    ctx.save();
    ctx.transform(1, 0, -0.16, 1, 22, 0);
    solid(ctx, up(v.title), { ...head, top: 82, cap: 104, fill: gradient(ctx, 82, 186, ['#ffffff', '#e4e4e6', '#85858c', '#f4f4f6']), stroke: '#101012', line: 8 }, '#3c3c40', 7);
    ctx.restore();
    words(ctx, up(v.store), { font: HEAVY, weight: 800, x: 368, top: 214, cap: 34, width: 460, fill: '#fff', stroke: '#000', line: 7 });
    words(ctx, v.bottom, { font: HEAVY, weight: 800, x: 368, top: 835, cap: 12, width: 380, fill: '#111' });
    words(ctx, `WA ${v.wa}`, { ...small, cap: 13, x: 52, top: 864, width: 300, fill: '#fff' });
    words(ctx, `TikTok ${v.tiktok}`, { ...small, cap: 13, align: 'center', x: 556, top: 864, width: 260, fill: '#fff' });
  }
}

function testiText(ctx, id, v) {
  frameText(ctx, id, v);
  if (id === 't1') {
    words(ctx, up(`${v.title} ${v.store}`), { font: POSTER, x: 22, top: 71, cap: 37, width: 692, align: 'left', squeeze: 0.92, fill: '#0d0d0f' });
    words(ctx, up(v.store), { font: HEAVY, weight: 800, x: 161, top: 434, cap: 20, width: 184, fill: '#0d0d0f' });
    words(ctx, up(v.bottom), { font: POSTER, x: 54, top: 1198, cap: 62, width: 340, align: 'left', squeeze: 1.3, fill: '#fff', shadow: 'rgba(20,60,110,.35)' });
  }
  if (id === 't2') {
    const blue = (top, bottom) => gradient(ctx, top, bottom, ['#3f7fdb', '#1f4fa6']);
    words(ctx, up(v.title), { font: HEAVY, weight: 800, x: 422, top: 164, cap: 44, width: 390, fill: blue(164, 208), stroke: '#fff', line: 14, shadow: 'rgba(10,40,100,.45)' });
    brush(ctx, v.store, { cx: 348, cy: 289, cap: 80, width: 540, colors: ['#3f86de', '#1d47a0'], outline: '#fff' });
    words(ctx, up(v.bottom), { font: HEAVY, weight: 800, x: 372, top: 1070, cap: 48, width: 490, fill: blue(1070, 1118), stroke: '#fff', line: 15, shadow: 'rgba(10,40,100,.45)' });
    const small = { font: HEAVY, weight: 800, cap: 18, fill: '#1d3f86' };
    words(ctx, v.tiktok, { ...small, x: 251, top: 1159, width: 188 });
    words(ctx, v.wa, { ...small, x: 570, top: 1156, width: 188 });
  }
  if (id === 't3') {
    const parts = up(v.store).split(/\s+/).filter(Boolean);
    const short = parts.length > 1 ? parts.slice(0, 3).map((w) => w[0]).join('') : (parts[0] || '').slice(0, 3);
    ctx.save();
    ctx.beginPath();
    [[664, 14], [696, 32], [696, 69], [664, 88], [632, 69], [632, 32]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = '#3a0c10';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d5151d';
    ctx.stroke();
    ctx.restore();
    words(ctx, short, { font: POSTER, x: 664, top: 40, cap: 22, width: 50, fill: '#ff5a5f' });
    [[`WhatsApp real ${v.store}`, v.wa], ['Instagram jual beli MLBB', v.igml], ['Instagram jual beli FF', v.igff]].forEach(([label, value], i) => {
      const y = i * 62;
      words(ctx, up(label), { font: HEAVY, weight: 800, x: 475, top: 941 + y, cap: 7, width: 160, align: 'left', fill: '#fff' });
      words(ctx, value, { font: HEAVY, weight: 800, x: 475, top: 958 + y, cap: 15, width: 162, align: 'left', fill: '#fff' });
    });
    words(ctx, up(v.store), { font: HEAVY, weight: 800, x: 367, top: 1244, cap: 20, width: 340, fill: '#1c1c20' });
  }
}

export function TestiTool() {
  const [id, setId] = useState('t1');
  const [values, setValues] = useState({});
  const [mode, setMode] = useState('auto');
  const { photos, pick, change, message } = usePhotos(14);
  const [editing, setEditing] = useState(null);
  const design = TESTI.find((d) => d.id === id);
  const offset = { t1: 0, t2: 3, t3: 5, t4: 6, t5: 8, t6: 10, t7: 12 }[id];
  const value = { ...BASE, ...design.start };
  Object.keys(values).forEach((k) => {
    const [owner, field] = k.split('.');
    if (owner === '*' || owner === id) value[field] = values[k];
  });
  /* judul dan tulisan bawah disimpan per design, sisanya dipakai bersama */
  const set = (field) => (text) => setValues((v) => ({ ...v, [`${field === 'title' || field === 'bottom' ? id : '*'}.${field}`]: text }));
  const { images, error } = useAssets([id]);
  const canvas = useRef(null);
  const mine = photos.slice(offset, offset + design.slots.length);
  const text = JSON.stringify(value);

  useEffect(() => {
    const el = canvas.current;
    el.width = Math.round(design.w * 1.5);
    el.height = Math.round(design.h * 1.5);
    if (!images) return;
    const ctx = el.getContext('2d');
    ctx.scale(1.5, 1.5);
    ctx.imageSmoothingQuality = 'high';
    design.slots.forEach((slot, i) => (photos[offset + i] ? place(ctx, photos[offset + i], slot, mode) : emptySlot(ctx, slot, `FOTO ${i + 1}`)));
    ctx.drawImage(images[0], 0, 0); /* bingkai di atas foto, layarnya tembus pandang */
    testiText(ctx, design.id, JSON.parse(text));
  }, [images, design, photos, offset, mode, text]);

  return (
    <ToolLayout
      form={
        <>
          <Picker label="Pilih design" list={TESTI} value={id} onChange={setId} />
          <div className="grid gap-2">
            {design.slots.map((_, i) => {
              const n = offset + i;
              return (
                <div key={`${id}-${i}`} className="space-y-2">
                  <div className="flex gap-2">
                    <div className="grid flex-1">
                      <FileButton
                        primary={!mine[i]}
                        onFile={(f) => {
                          pick(n, f);
                          setEditing(null);
                        }}
                      >
                        {design.labels[i]}
                        {mine[i] ? ' ✓' : ''}
                      </FileButton>
                    </div>
                    {mine[i] && (
                      <button type="button" className="btn" aria-expanded={editing === n} onClick={() => setEditing(editing === n ? null : n)}>
                        {editing === n ? 'Selesai' : 'Potong'}
                      </button>
                    )}
                  </div>
                  {editing === n && mine[i] && <Cropper src={mine[i].src} crop={mine[i].crop} onChange={(p) => change(n, p)} />}
                </div>
              );
            })}
          </div>
          {message && <p className="text-sm text-red-400">{message}</p>}
          <Segmented label="Ukuran foto" options={[['auto', 'Otomatis'], ['penuh', 'Penuh'], ['utuh', 'Utuh']]} value={mode} onChange={setMode} />
          {design.fields.map(([field, label]) => (
            <Field key={field} label={label} value={value[field]} onChange={set(field)} />
          ))}
        </>
      }
      preview={<Preview canvas={canvas} ready={Boolean(images && mine.some(Boolean))} error={error} file={`testimoni-${id}.png`} />}
    />
  );
}
