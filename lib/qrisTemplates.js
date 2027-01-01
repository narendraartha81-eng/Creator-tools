/* Template "Buat Sendiri": digambar dari kode, jadi karakter dan warnanya bebas diganti.
   Semua ukuran memakai lebar 736. */
import { BUBBLE, HEAVY, SCRIPT, POSTER, box, bubble, qrCard, up, words } from './draw';

/* ---------- warna ---------- */
export const COLORS = [
  ['Cokelat', '#b07a54'],
  ['Oranye', '#f26b12'],
  ['Pink', '#ea7cab'],
  ['Merah', '#9b2431'],
  ['Biru', '#3f62d6'],
  ['Ungu', '#7c48c8'],
  ['Hijau', '#2d9a5c'],
  ['Abu', '#7b8296'],
];

export function palette(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const tone = (light, sat = 1) => `hsl(${h.toFixed(0)} ${(Math.min(1, s * sat) * 100).toFixed(0)}% ${(light * 100).toFixed(0)}%)`;
  const base = Math.min(0.6, Math.max(0.3, l));
  return { main: tone(base), deep: tone(base * 0.62), soft: tone(base + (1 - base) * 0.5, 0.95), pale: tone(0.93, 0.8), night: tone(0.17, 0.7) };
}

/* ---------- karakter ---------- */
function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/* latar polos dihapus dengan merambat dari tepi foto */
function removeBackground(data, w, h) {
  const p = data.data;
  const corner = [0, (w - 1) * 4, (h - 1) * w * 4, (h * w - 1) * 4];
  const base = [0, 1, 2].map((k) => corner.map((i) => p[i + k]).sort((a, b) => a - b)[1]);
  const near = (i) => Math.abs(p[i * 4] - base[0]) + Math.abs(p[i * 4 + 1] - base[1]) + Math.abs(p[i * 4 + 2] - base[2]) < 60;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let end = 0;
  const add = (i) => {
    if (seen[i] || !near(i)) return;
    seen[i] = 1;
    queue[end++] = i;
  };
  for (let x = 0; x < w; x += 1) {
    add(x);
    add((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    add(y * w);
    add(y * w + w - 1);
  }
  for (let n = 0; n < end; n += 1) {
    const i = queue[n];
    const x = i % w;
    if (x > 0) add(i - 1);
    if (x < w - 1) add(i + 1);
    if (i >= w) add(i - w);
    if (i < w * (h - 1)) add(i + w);
  }
  for (let i = 0; i < w * h; i += 1) if (seen[i]) p[i * 4 + 3] = 0;
  return end / (w * h);
}

/* siapkan foto karakter: potong, hapus latar bila bisa, buang tepi kosong */
export function prepareCharacter({ src, crop }, erase) {
  const k = Math.min(1, 900 / Math.max(src.width * crop.w, src.height * crop.h));
  const c = canvasOf(src.width * crop.w * k, src.height * crop.h * k);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, src.width * crop.x, src.height * crop.y, src.width * crop.w, src.height * crop.h, 0, 0, c.width, c.height);
  const { width: w, height: h } = c;
  const data = ctx.getImageData(0, 0, w, h);
  let clear = 0;
  for (let i = 3; i < data.data.length; i += 4) if (data.data[i] < 40) clear += 1;
  const transparent = clear / (w * h) > 0.02;
  let cut = transparent;
  if (!transparent && erase) {
    const gone = removeBackground(data, w, h);
    cut = gone > 0.05 && gone < 0.92;
    if (cut) ctx.putImageData(data, 0, 0);
  }
  if (!cut) return { image: c, cut: false, transparent };
  const p = ctx.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1)
      if (p[(y * w + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 <= x0 || y1 <= y0) return { image: c, cut: false, transparent };
  const trimmed = canvasOf(x1 - x0 + 1, y1 - y0 + 1);
  trimmed.getContext('2d').drawImage(c, x0, y0, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
  return { image: trimmed, cut: true, transparent };
}

/* garis tepi stiker: gelap di luar, putih di dalam */
export function sticker({ image, cut }, dark) {
  const edge = Math.max(image.width, image.height) * 0.018;
  const pad = Math.ceil(edge * 1.7);
  const out = canvasOf(image.width + pad * 2, image.height + pad * 2);
  const ctx = out.getContext('2d');
  if (!cut) {
    const r = edge * 2.5;
    box(ctx, pad * 0.2, pad * 0.2, out.width - pad * 0.4, out.height - pad * 0.4, r, dark);
    box(ctx, pad * 0.5, pad * 0.5, out.width - pad, out.height - pad, r * 0.85, '#fff');
    ctx.save();
    box(ctx, pad, pad, image.width, image.height, r * 0.7);
    ctx.clip();
    ctx.drawImage(image, pad, pad);
    ctx.restore();
    return out;
  }
  const ring = (color, radius) => {
    const shape = canvasOf(image.width, image.height);
    const s = shape.getContext('2d');
    s.drawImage(image, 0, 0);
    s.globalCompositeOperation = 'source-in';
    s.fillStyle = color;
    s.fillRect(0, 0, shape.width, shape.height);
    for (let a = 0; a < 24; a += 1) ctx.drawImage(shape, pad + Math.cos((a / 12) * Math.PI) * radius, pad + Math.sin((a / 12) * Math.PI) * radius);
  };
  ring(dark, edge * 1.6);
  ring('#fff', edge);
  ctx.drawImage(image, pad, pad);
  return out;
}

/* ---------- hiasan ---------- */
function sparkle(ctx, x, y, r, fill = '#fff', edge) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

function heart(ctx, x, y, s, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.8);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.8);
  ctx.fillStyle = fill;
  ctx.fill();
}

function disc(ctx, x, y, r, fill, stroke, line = 3) {
  box(ctx, x - r, y - r, r * 2, r * 2, r, fill, stroke, line);
}

function checker(ctx, x, y, w, h, size, color) {
  ctx.fillStyle = color;
  for (let j = 0; j * size < h; j += 1) for (let i = j % 2; i * size < w; i += 2) ctx.fillRect(x + i * size, y + j * size, Math.min(size, w - i * size), Math.min(size, h - j * size));
}

function dots(ctx, x, y, w, h, color, gap = 16, r = 2.4) {
  ctx.fillStyle = color;
  for (let j = 0; j * gap <= h; j += 1)
    for (let i = 0; i * gap <= w; i += 1) {
      ctx.beginPath();
      ctx.arc(x + i * gap + (j % 2) * (gap / 2), y + j * gap, r, 0, Math.PI * 2);
      ctx.fill();
    }
}

function stripes(ctx, x, y, w, h, color, gap = 40, width = 18) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (let i = -h; i < w + h; i += gap) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h, y);
    ctx.stroke();
  }
  ctx.restore();
}

function background(ctx, h, from, to) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 736, h);
}

const label = (ctx, text, x, y, cap, width, fill, extra) => words(ctx, text, { font: HEAVY, weight: 800, x, top: y - cap / 2, cap, width, fill, ...extra });

/* karakter ditaruh di bingkainya; ukuran dan posisi bisa digeser pemakai */
function character(ctx, art, [x, y, w, h], { zoom, dx, dy }) {
  if (!art) {
    ctx.save();
    ctx.setLineDash([12, 10]);
    box(ctx, x + w * 0.14, y + h * 0.2, w * 0.72, h * 0.65, 30, 'rgba(255,255,255,.5)', 'rgba(0,0,0,.3)', 4);
    ctx.restore();
    label(ctx, 'KARAKTER', x + w / 2, y + h * 0.52, 20, w * 0.6, 'rgba(0,0,0,.45)');
    return;
  }
  const { image, cut } = art;
  const fit = (Math.min(w / image.width, h / image.height) * zoom) / 100;
  const dw = image.width * fit;
  const dh = image.height * fit;
  const cx = x + w / 2 + (dx / 100) * 736;
  const top = cut ? y + h - dh : y + (h - dh) / 2;
  ctx.drawImage(image, cx - dw / 2, top + (dy / 100) * 736, dw, dh);
}

/* bulatan kecil berisi wajah karakter (bagian tengah atas) */
function face(ctx, v, x, y, r) {
  disc(ctx, x, y, r + 7, '#fff', v.c.deep, 4);
  ctx.save();
  disc(ctx, x, y, r, v.c.soft);
  ctx.clip();
  if (v.face) {
    const side = Math.min(v.face.width, v.face.height * 0.62);
    ctx.drawImage(v.face, (v.face.width - side) / 2, 0, side, side, x - r, y - r, r * 2, r * 2);
  } else {
    heart(ctx, x, y, r * 0.45, '#fff');
  }
  ctx.restore();
}

/* ---------- template ---------- */
function scanMe(ctx, v) {
  const { c } = v;
  background(ctx, 736, '#fff', c.pale);
  dots(ctx, 640, 60, 90, 130, c.soft);
  dots(ctx, 10, 590, 60, 130, c.soft);
  box(ctx, 14, 112, 390, 465, 40, c.soft, c.deep, 4);
  box(ctx, 30, 128, 358, 433, 30, c.pale);
  character(ctx, v.art, [318, 60, 425, 550], v);
  box(ctx, 40, 168, 326, 326, 40, '#fff', c.deep, 7);
  box(ctx, 33, 300, 16, 62, 8, '#fff', c.deep, 4);
  box(ctx, 357, 250, 16, 110, 8, '#fff', c.deep, 4);
  qrCard(ctx, v.qr, [203, 331, 296]);
  box(ctx, 70, -20, 596, 66, 28, '#fff', c.deep, 4);
  box(ctx, 86, 5, 128, 31, 16, c.soft);
  ['Payment', 'Profile', 'Menu', 'Home', 'Catalog'].forEach((t, i) => label(ctx, t, [150, 278, 386, 481, 585][i], 21, 14, 110, c.deep));
  bubble(ctx, 'Scan me', { x: 195, y: 110, cap: 62, width: 340, fill: [c.soft, c.main], outer: c.deep, font: SCRIPT, weight: 400, angle: -2 });
  [['QRIS PAYMENT', 636, 440, 180], ['BAYAR YUK', 525, 502, 152]].forEach(([t, x, y, w]) => {
    box(ctx, x - w / 2, y - 22, w, 44, 10, c.main, '#fff', 3);
    label(ctx, t, x, y, 16, w - 22, '#fff');
  });
  sparkle(ctx, 388, 497, 30, '#fff', c.deep);
  sparkle(ctx, 30, 585, 34, '#fff', c.deep);
  box(ctx, -20, 590, 776, 170, 36, '#fff', c.deep, 5);
  checker(ctx, 0, 665, 736, 71, 24, c.soft);
  box(ctx, 92, 508, 244, 60, 18, '#fff', c.deep, 4);
  label(ctx, v.note1, 214, 526, 13, 222, c.deep);
  label(ctx, v.note2, 214, 550, 13, 222, c.deep);
  bubble(ctx, v.store, { x: 368, y: 640, cap: 72, width: 600, fill: [c.soft, c.deep], outer: c.deep });
  bubble(ctx, v.tagline, { x: 368, y: 700, cap: 24, width: 470, fill: [c.main, c.main], outer: c.main, font: SCRIPT, weight: 400, thick: 0.8 });
  sparkle(ctx, 680, 610, 22, '#fff', c.main);
}

function scanHere(ctx, v) {
  const { c } = v;
  background(ctx, 736, c.pale, c.main);
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 736; x += 26) ctx.strokeRect(x, 62, 26, 26);
  disc(ctx, 690, 430, 150, 'rgba(255,255,255,.28)');
  dots(ctx, 620, 340, 110, 180, 'rgba(255,255,255,.7)');
  box(ctx, -30, -30, 690, 88, 30, '#fff', c.deep, 4);
  ['Profile', 'Payment', 'Catalog', 'Testimoni'].forEach((t, i) => {
    box(ctx, 8 + i * 140, 11, 132, 33, 17, c.main);
    label(ctx, t, 74 + i * 140, 27.5, 13, 112, '#fff');
  });
  ctx.save();
  ctx.translate(200, 405);
  ctx.rotate(-0.07);
  box(ctx, -185, -215, 370, 430, 34, '#fff');
  ctx.clip();
  stripes(ctx, -185, -215, 370, 430, c.main);
  ctx.restore();
  character(ctx, v.art, [365, 70, 375, 540], v);
  ctx.save();
  ctx.translate(200, 355);
  ctx.rotate(-0.105);
  box(ctx, -152, -152, 304, 304, 36, '#fff', c.deep, 7);
  box(ctx, 142, -55, 18, 110, 9, '#fff', c.deep, 4);
  ctx.restore();
  qrCard(ctx, v.qr, [200, 355, 272, -6]);
  [[370, 245], [384, 335], [396, 425]].forEach(([x, y]) => disc(ctx, x, y, 12, '#fff', c.deep, 4));
  bubble(ctx, 'Scan here!', { x: 205, y: 140, cap: 60, width: 370, fill: [c.soft, c.main], outer: c.deep, font: SCRIPT, weight: 400, angle: -3 });
  ctx.save();
  ctx.translate(222, 556);
  ctx.rotate(-0.105);
  box(ctx, -140, -42, 280, 84, 18, '#fff', c.deep, 5);
  label(ctx, v.note1, 0, -13, 14, 250, c.deep);
  label(ctx, v.note2, 0, 15, 14, 250, c.deep);
  ctx.restore();
  disc(ctx, 55, 650, 55, '#fff', c.deep, 5);
  ctx.strokeStyle = c.main;
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let a = 0; a < 16; a += 0.2) ctx.lineTo(55 + Math.cos(a) * a * 2.2, 650 + Math.sin(a) * a * 2.2);
  ctx.stroke();
  box(ctx, -10, 695, 756, 50, 0, c.main, '#fff', 4);
  words(ctx, Array(4).fill(up(v.store)).join('  •  '), { font: HEAVY, weight: 800, x: 368, top: 709, cap: 14, width: 716, fill: '#fff' });
  bubble(ctx, v.store, { x: 462, y: 645, cap: 70, width: 490, fill: [c.soft, c.main], outer: c.deep, angle: -2 });
}

function pinkFrame(ctx, v) {
  const { c } = v;
  background(ctx, 736, c.pale, c.soft);
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 9) {
    ctx.beginPath();
    ctx.moveTo(368, 330);
    ctx.arc(368, 330, 700, a, a + Math.PI / 22);
    ctx.fill();
  }
  character(ctx, v.art, [-10, 20, 300, 520], v);
  box(ctx, 272, 112, 408, 425, 40, c.soft, c.main, 7);
  box(ctx, 290, 130, 372, 372, 34, c.main);
  qrCard(ctx, v.qr, [476, 316, 346]);
  box(ctx, 305, 512, 110, 14, 7, '#fff');
  [575, 602].forEach((x) => disc(ctx, x, 519, 9, '#fff'));
  bubble(ctx, 'Scan Here!', { x: 476, y: 66, cap: 52, width: 360, fill: [c.soft, c.main], outer: c.main });
  box(ctx, 674, 170, 48, 268, 24, '#fff', c.main, 4);
  heart(ctx, 698, 210, 12, c.main);
  disc(ctx, 698, 262, 11, null, c.main, 5);
  box(ctx, 689, 303, 18, 28, 3, null, c.main, 5);
  [370, 388, 406].forEach((y) => disc(ctx, 698, y, 4, c.main));
  [[58, 318, 34], [96, 302, 44], [136, 320, 32], [78, 344, 36], [118, 346, 36]].forEach(([x, y, r]) => disc(ctx, x, y, r + 5, c.main));
  [[58, 318, 34], [96, 302, 44], [136, 320, 32], [78, 344, 36], [118, 346, 36]].forEach(([x, y, r]) => disc(ctx, x, y, r, '#fff'));
  label(ctx, 'Hello', 98, 312, 19, 100, c.main);
  label(ctx, 'There!', 98, 342, 19, 100, c.main);
  box(ctx, 272, 550, 448, 150, 26, '#fff', c.main, 5);
  box(ctx, 282, 606, 428, 84, 18, c.pale);
  [510, 545, 580].forEach((x) => heart(ctx, x, 578, 12, c.main));
  face(ctx, v, 358, 630, 44);
  label(ctx, v.note1, 568, 625, 13, 260, c.deep);
  label(ctx, v.note2, 568, 652, 13, 260, c.deep);
  bubble(ctx, 'Note!', { x: 655, y: 695, cap: 28, width: 120, fill: [c.soft, c.main], outer: c.main });
  const [first, ...rest] = v.store.trim().split(/\s+/);
  const second = rest.join(' ');
  bubble(ctx, first, { x: 142, y: second ? 455 : 540, cap: 72, width: 240, fill: [c.soft, c.main], outer: c.main, angle: -3 });
  bubble(ctx, second, { x: 150, y: 545, cap: 66, width: 240, fill: [c.soft, c.main], outer: c.main, angle: -3 });
  [[70, 690, 26], [700, 40, 22], [255, 270, 14], [668, 460, 16]].forEach(([x, y, r]) => sparkle(ctx, x, y, r));
}

function stickerPop(ctx, v) {
  const { c } = v;
  background(ctx, 736, c.deep, c.night);
  checker(ctx, 430, 70, 306, 190, 38, 'rgba(255,255,255,.14)');
  checker(ctx, 0, 520, 320, 216, 38, 'rgba(255,255,255,.1)');
  [[150, 330, 250], [60, 620, 170], [320, 90, 130], [700, 690, 120]].forEach(([x, y, r]) => disc(ctx, x, y, r, '#fff'));
  [[150, 330, 225], [320, 90, 108]].forEach(([x, y, r]) => disc(ctx, x, y, r, c.pale));
  dots(ctx, 10, 440, 200, 150, c.soft);
  character(ctx, v.art, [-10, 25, 470, 690], v);
  ctx.save();
  ctx.translate(535, 470);
  ctx.rotate(0.14);
  box(ctx, -184, -184, 368, 368, 44, '#fff', c.deep, 10);
  ctx.restore();
  qrCard(ctx, v.qr, [535, 470, 324, 8]);
  const title = { cap: 74, fill: [c.main, c.deep], outer: c.deep, thick: 1.1 };
  bubble(ctx, 'Scan', { ...title, x: 505, y: 120, width: 300 });
  bubble(ctx, 'Here', { ...title, x: 550, y: 218, width: 280 });
  box(ctx, 140, 624, 264, 62, 31, '#fff', c.deep, 6);
  words(ctx, v.store, { font: BUBBLE, weight: 700, x: 282, top: 643, cap: 24, width: 206, fill: c.deep });
  face(ctx, v, 92, 655, 55);
  face(ctx, v, 665, 125, 40);
  [[405, 250, 18], [715, 265, 14], [320, 700, 16]].forEach(([x, y, r]) => sparkle(ctx, x, y, r));
}

function paymentCard(ctx, v) {
  const { c } = v;
  background(ctx, 920, c.soft, c.main);
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  for (let i = 0; i < 110; i += 1) {
    const a = (i * 2.399) % (Math.PI * 2);
    const from = 380 + ((i * 47) % 190);
    ctx.lineWidth = 1 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(368 + Math.cos(a) * from, 430 + Math.sin(a) * from);
    ctx.lineTo(368 + Math.cos(a) * 760, 430 + Math.sin(a) * 760);
    ctx.stroke();
  }
  disc(ctx, 560, 260, 170, 'rgba(255,255,255,.28)');
  character(ctx, v.art, [300, 60, 445, 870], v);
  [['PAYMENT', 72, '#fff', c.deep], ['PRICE', 117, c.deep, '#fff'], ['ACCOUNT', 162, c.deep, '#fff']].forEach(([t, y, fill, ink]) => {
    box(ctx, 5, y - 20, 315, 40, 20, fill, fill === '#fff' ? c.deep : '#fff', 4);
    words(ctx, t, { font: BUBBLE, weight: 700, x: 160, top: y - 10, cap: 20, width: 260, fill: ink });
  });
  bubble(ctx, v.store, { x: 185, y: 226, cap: 36, width: 310, fill: [c.main, c.deep], outer: c.deep, angle: -2 });
  box(ctx, 24, 266, 422, 430, 48, '#fff', c.deep, 7);
  qrCard(ctx, v.qr, [235, 475, 390]);
  box(ctx, 34, 676, 398, 38, 19, c.pale, c.deep, 4);
  words(ctx, 'QRIS ALL PAYMENT', { font: BUBBLE, weight: 700, x: 233, top: 687, cap: 16, width: 340, fill: c.deep });
  box(ctx, -30, 810, 398, 140, 38, c.pale, '#fff', 5);
  [['THANKS FOR', 845], ['BUYING', 882]].forEach(([t, y]) => {
    box(ctx, -20, y - 15, 356, 30, 15, c.main);
    words(ctx, t, { font: BUBBLE, weight: 700, x: 170, top: y - 8, cap: 16, width: 280, fill: '#fff' });
  });
  label(ctx, v.note1, 235, 742, 13, 390, '#fff', { shadow: 'rgba(0,0,0,.5)' });
  label(ctx, v.note2, 235, 768, 13, 390, '#fff', { shadow: 'rgba(0,0,0,.5)' });
}

function crossLine(ctx, v) {
  const { c } = v;
  ctx.fillStyle = c.soft;
  ctx.fillRect(0, 0, 736, 736);
  const band = (angle, y) => {
    ctx.save();
    ctx.translate(368, y);
    ctx.rotate(angle);
    ctx.fillStyle = c.pale;
    ctx.fillRect(-600, -62, 1200, 124);
    ctx.fillStyle = c.deep;
    [-42, -14, 14, 42].forEach((o) => ctx.fillRect(-600, o, 1200, 6));
    for (let x = -600; x < 600; x += 74) ctx.fillRect(x, -62, 6, 124);
    ctx.restore();
  };
  band(0.72, 260);
  band(-0.72, 360);
  /* kepala terbalik di pojok kiri atas */
  if (v.art) {
    const { image } = v.art;
    const part = Math.min(image.height, image.width * 1.05);
    const h = (part * 270) / image.width;
    ctx.save();
    ctx.translate(140, h / 2 - 20);
    ctx.rotate(Math.PI);
    ctx.drawImage(image, 0, 0, image.width, part, -135, -h / 2, 270, h);
    ctx.restore();
  }
  box(ctx, 32, 247, 464, 464, 24, c.soft, c.night, 7);
  box(ctx, 52, 267, 424, 424, 10, c.night);
  qrCard(ctx, v.qr, [264, 479, 398]);
  character(ctx, v.art, [448, 215, 300, 530], v);
  bubble(ctx, 'SCAN HERE', { x: 462, y: 130, cap: 70, width: 450, fill: [c.soft, c.main], outer: c.night, font: POSTER, weight: 400, wobble: 0 });
  bubble(ctx, 'scan here', { x: 462, y: 165, cap: 30, width: 320, fill: [c.night, c.night], outer: c.night, font: SCRIPT, weight: 400, thick: 0.9 });
  box(ctx, 322, 208, 250, 42, 21, '#fff', c.night, 4);
  words(ctx, v.store, { font: BUBBLE, weight: 700, x: 447, top: 220, cap: 18, width: 220, fill: c.night });
}

export const TEMPLATES = [
  { id: 'm1', name: 'Scan me', h: 736, color: '#b07a54', draw: scanMe },
  { id: 'm2', name: 'Scan here', h: 736, color: '#f26b12', draw: scanHere },
  { id: 'm3', name: 'Bingkai', h: 736, color: '#ea7cab', draw: pinkFrame },
  { id: 'm4', name: 'Stiker', h: 736, color: '#9b2431', draw: stickerPop },
  { id: 'm5', name: 'Payment', h: 920, color: '#3f62d6', draw: paymentCard },
  { id: 'm6', name: 'Silang', h: 736, color: '#7b8296', draw: crossLine },
];
