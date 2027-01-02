/* Tempat karakter di tiap design (satuan ukuran asli gambar), ganti warna, garis tepi. */

export const COLORS = [
  ['Biru', '#2f7bff'],
  ['Merah', '#ff3344'],
  ['Ungu', '#9a3bff'],
  ['Pink', '#ff5fa2'],
  ['Oranye', '#ff8a1f'],
  ['Kuning', '#ffc61a'],
  ['Hijau', '#22c55e'],
  ['Toska', '#14c6c6'],
];

/* area: kotak karakter (rata bawah). hue: warna utama design aslinya. */
export const SPOTS = {
  q1: { area: [0, 262, 730, 992], hue: 215, glow: '#3b8cff' },
  q2: { area: [0, 262, 730, 992], hue: 355, glow: '#ff3b4e' },
  q3: { area: [0, 262, 730, 992], hue: 275, glow: '#a23bff' },
  q4: { area: [0, 262, 730, 992], hue: 130, glow: '#34e05a' },
  q5: { area: [0, 70, 356, 660], hue: 218, glow: '#a8dcff', keep: [[12, 598, 164, 734]], heads: [[630, 572, 150]] },
  q6: {
    area: [340, 66, 420, 670],
    hue: 28,
    heads: [[640, 636, 196, [[632, 530], [736, 566], [736, 736], [560, 736], [543, 636]]]],
  },
  q7: { area: [386, 66, 350, 560], hue: 24 },
  q8: { area: [10, 60, 300, 450], hue: 335, heads: [[397, 597, 108, 'kotak']] },
  q9: { area: [440, 214, 320, 522], hue: 30, gray: true, flip: [112, 244, 330] },
  q10: { area: [390, 60, 356, 860], hue: 224 },
  q11: { area: [0, 30, 430, 706], hue: 354, heads: [[656, 150, 128], [100, 646, 142]] },
};

export function blank(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}

function hueOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const c = max - Math.min(r, g, b) || 1;
  const h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return h * 60;
}

/* putar warna; terang gelap dan pekatnya tetap, putih dan hitam tidak berubah */
export function recolor(img, color, spot) {
  if (!color) return img;
  const out = blank(img.width, img.height);
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, out.width, out.height);
  const px = data.data;
  const target = hueOf(color) / 60;
  const shift = (target - spot.hue / 60 + 6) % 6;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    let max = r > g ? (r > b ? r : b) : g > b ? g : b;
    let min = r < g ? (r < b ? r : b) : g < b ? g : b;
    let c = max - min;
    let h;
    if (spot.gray && c < 34 && max > 60 && max < 225) {
      /* latar abu diberi warna */
      const mid = (max + min) / 2;
      max = mid + 24;
      min = mid - 24;
      c = 48;
      h = target;
    } else {
      if (c < 5) continue;
      h = max === r ? (g - b) / c : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
      h = (h + shift + 12) % 6;
    }
    const x = min + c * (1 - Math.abs((h % 2) - 1));
    const s = h | 0;
    px[i] = s === 0 || s === 5 ? max : s === 1 || s === 4 ? x : min;
    px[i + 1] = s === 1 || s === 2 ? max : s === 0 || s === 3 ? x : min;
    px[i + 2] = s === 3 || s === 4 ? max : s === 2 || s === 5 ? x : min;
  }
  ctx.putImageData(data, 0, 0);
  /* bagian yang warnanya harus tetap, misalnya ikon game */
  const k = img.width / 736;
  for (const [x0, y0, x1, y1] of spot.keep || []) {
    ctx.clearRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
    ctx.drawImage(img, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
  }
  return out;
}

/* design gelap diberi pendar, design terang diberi garis putih seperti stiker */
export function outline(cut, spot, color) {
  const r = Math.max(4, Math.round(Math.max(cut.width, cut.height) * (spot.glow ? 0.03 : 0.012)));
  const out = blank(cut.width + r * 2, cut.height + r * 2);
  const ctx = out.getContext('2d');
  if (spot.glow) {
    ctx.shadowColor = color || spot.glow;
    ctx.shadowBlur = r * 0.9;
    ctx.drawImage(cut, r, r);
    ctx.drawImage(cut, r, r);
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
  } else {
    for (let i = 0; i < 24; i += 1) ctx.drawImage(cut, r + Math.cos((i * Math.PI) / 12) * r, r + Math.sin((i * Math.PI) / 12) * r);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(cut, r, r);
  out.pad = r;
  return out;
}

/* letak karakter: [x, y, lebar, tinggi] */
export function rectOf(cut, spot, pos) {
  const [x, y, w, h] = spot.area;
  const k = Math.min(h / cut.height, (w * 1.3) / cut.width) * (pos.zoom / 100);
  const dw = cut.width * k;
  const dh = cut.height * k;
  return [x + w / 2 - dw / 2 + pos.x, y + h - dh + pos.y, dw, dh];
}

function place(ctx, art, cut, [x, y, w]) {
  const k = w / cut.width;
  ctx.drawImage(art, x - art.pad * k, y - art.pad * k, art.width * k, art.height * k);
}

export function drawCharacter(ctx, art, cut, spot, pos) {
  if (spot.flip) {
    /* salinan terbalik di pojok kiri atas, seperti design aslinya */
    const [cx, bottom, tall] = spot.flip;
    const w = (cut.width * tall) / cut.height;
    ctx.save();
    ctx.translate(cx, bottom);
    ctx.rotate(Math.PI);
    place(ctx, art, cut, [-w / 2, 0, w]);
    ctx.restore();
  }
  place(ctx, art, cut, rectOf(cut, spot, pos));
}

/* bagian kepala: kotak paling atas dari potongan */
function headOf(cut) {
  const side = Math.min(cut.width, cut.height * 0.8);
  const probe = blank(64, 24);
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(cut, 0, 0, cut.width, side * 0.6, 0, 0, 64, 24);
  const px = ctx.getImageData(0, 0, 64, 24).data;
  let sum = 0;
  let total = 0;
  for (let i = 3; i < px.length; i += 4) {
    sum += px[i] * (((i >> 2) % 64) + 0.5);
    total += px[i];
  }
  const center = total ? (sum / total / 64) * cut.width : cut.width / 2;
  return [Math.min(cut.width - side, Math.max(0, center - side / 2)), 0, side];
}

/* tempat gambar kecil (stiker) diisi kepala karakter yang sama */
export function drawExtras(ctx, art, cut, spot) {
  const [sx, sy, side] = headOf(cut);
  for (const [cx, cy, size, shape] of spot.heads || []) {
    const path = new Path2D();
    if (Array.isArray(shape)) {
      shape.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      path.closePath();
    } else if (shape === 'kotak') path.roundRect(cx - size / 2, cy - size / 2, size, size, size * 0.2);
    else path.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.save();
    ctx.fillStyle = spot.glow ? '#0d2a6b' : '#f6f1f4';
    ctx.fill(path);
    ctx.clip(path);
    const k = size / side;
    ctx.drawImage(cut, sx, sy, side, side, cx - size / 2, cy - size / 2, side * k, side * k);
    ctx.restore();
    ctx.lineWidth = size * 0.05;
    ctx.strokeStyle = '#fff';
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  }
}
