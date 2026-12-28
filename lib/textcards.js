/* Tiga kartu teks 1080×1920: chat lobi game, teks di laptop, dan teks grunge */
import { stamp } from './stamp';

export const W = 1080;
export const H = 1920;
const UI = 'Roboto, Inter, system-ui, sans-serif';
const TALL = 'RelicLaptop, "Roboto Condensed", "Arial Narrow", sans-serif';
const HEAVY = `RelicGrunge, ${UI}`;

function box(ctx, x, y, w, h, r, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function write(ctx, text, x, y, font, color, align = 'left', max) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, max);
}

function wrap(ctx, text, max) {
  const lines = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(/ +/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= max || !line) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

function fresh(canvas) {
  canvas.width = W;
  canvas.height = H;
  return canvas.getContext('2d');
}

/* ---------- Chat lobi ---------- */

function frame(ctx, y, version, photo, gender) {
  const x = 14;
  const size = 200;
  box(ctx, x - 8, y - 8, size + 16, size + 16, 30, version === 'v1' ? '#b98a63' : '#8b6fd6');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 24);
  ctx.clip();
  ctx.fillStyle = '#d7dce6';
  ctx.fillRect(x, y, size, size);
  if (photo) {
    const s = Math.max(size / photo.width, size / photo.height);
    ctx.drawImage(photo, x + (size - photo.width * s) / 2, y + (size - photo.height * s) / 2, photo.width * s, photo.height * s);
  } else {
    dot(ctx, x + 100, y + 80, 38, '#8a93a8');
    dot(ctx, x + 100, y + 200, 72, '#8a93a8');
  }
  ctx.restore();
  if (version === 'v2') {
    /* hiasan bingkai buatan sendiri */
    [[x + 196, y + 2, 34, '#8fb7ff'], [x + 40, y - 6, 22, '#b79cff'], [x + 96, y - 14, 16, '#cdb8ff']].forEach(([a, b, r, c]) => dot(ctx, a, b, r, c));
    for (let i = 0; i < 5; i++) dot(ctx, x + 40 + i * 32, y + size + 8 - (i % 2) * 8, 15, i % 2 ? '#efeaff' : '#a78bfa');
  }
  /* bendera */
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 36, y + 34, 46, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e23b3b';
  ctx.fillRect(x - 12, y - 14, 96, 48);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 12, y + 34, 96, 48);
  ctx.restore();
  if (gender !== 'none') {
    box(ctx, x + size - 56, y + size - 62, 58, 64, 10, gender === 'f' ? '#a34fc4' : '#3b7ddd');
    write(ctx, gender === 'f' ? '♀' : '♂', x + size - 27, y + size - 29, `700 54px ${UI}`, '#fff', 'center');
  }
}

/* lambang peringkat: desain sendiri */
function emblem(ctx, x, y) {
  const shield = (r, color) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.86, y - r * 0.45);
    ctx.lineTo(x + r * 0.66, y + r * 0.6);
    ctx.lineTo(x, y + r * 1.08);
    ctx.lineTo(x - r * 0.66, y + r * 0.6);
    ctx.lineTo(x - r * 0.86, y - r * 0.45);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  shield(46, '#e7b65c');
  shield(34, '#8a5a2b');
  shield(24, '#f6d488');
  dot(ctx, x, y - 2, 10, '#5fd0e8');
}

/* ikon terjemah kecil di samping chat */
function translateIcon(ctx, x, y) {
  box(ctx, x - 36, y - 26, 44, 42, 10, 'rgba(225,233,248,.55)');
  box(ctx, x - 10, y - 14, 46, 44, 10, '#eef3ff');
  write(ctx, '文', x - 22, y - 7, `700 26px ${UI}`, '#2a3a5c', 'center');
  write(ctx, 'A', x + 13, y + 10, `800 32px ${UI}`, '#2a3a5c', 'center');
}

export function renderLobby(canvas, { version, title, name, level, gender, photo, messages }) {
  const ctx = fresh(canvas);
  const back = ctx.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, '#1b2742');
  back.addColorStop(0.5, '#27364f');
  back.addColorStop(1, '#1e2b47');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#141d33';
  ctx.fillRect(0, 0, W, 168);
  const tab = ctx.createLinearGradient(0, 0, 0, 165);
  tab.addColorStop(0, '#2b4a72');
  tab.addColorStop(1, '#6ea9cf');
  box(ctx, 450, 14, 640, 150, 16, tab);
  write(ctx, 'Squad', 40, 90, `700 74px Georgia, serif`, '#8fa3c2');
  write(ctx, 'Teman', 765, 90, `700 74px Georgia, serif`, '#eef6ff', 'center');
  ctx.strokeStyle = 'rgba(160,190,230,.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-4, 182, 562, 156);
  write(ctx, title, 40, 262, `400 62px ${UI}`, '#8fc3ea', 'left', 480);

  let y = 380;
  for (const text of messages) {
    ctx.font = `400 56px ${UI}`;
    const lines = wrap(ctx, text, 640).slice(0, 2);
    const width = Math.max(200, ...lines.map((l) => Math.min(ctx.measureText(l).width, 640))) + 60;
    const height = 62 + lines.length * 62;
    if (y + 110 + height > 1720) break;
    frame(ctx, y + 4, version, photo, gender);
    emblem(ctx, 282, y + 38);
    let x = 385;
    if (version === 'v1' && level) {
      write(ctx, level, x, y + 40, `500 62px ${UI}`, '#f2c552');
      x += ctx.measureText(level).width + 24;
    } else x = 345;
    write(ctx, name, x, y + 40, `400 ${version === 'v1' ? 60 : 52}px ${UI}`, '#c9d3e6', 'left', 1040 - x);
    box(ctx, 240, y + 108, width, height, 12, '#3d4e70');
    ctx.beginPath();
    ctx.moveTo(244, y + 108);
    ctx.lineTo(222, y + 108);
    ctx.lineTo(244, y + 140);
    ctx.fillStyle = '#3d4e70';
    ctx.fill();
    lines.forEach((l, i) => write(ctx, l, 268, y + 170 + i * 62, `400 56px ${UI}`, '#eef2fa', 'left', 640));
    translateIcon(ctx, 240 + width + 72, y + 108 + height - 34);
    y += Math.max(320, 110 + height + 80);
  }

  ctx.fillStyle = '#17223a';
  ctx.fillRect(0, 1752, W, 168);
  dot(ctx, 100, 1836, 48, '#2f4268');
  write(ctx, '☺', 100, 1838, `400 72px ${UI}`, '#9fc0ea', 'center');
  box(ctx, 176, 1788, 560, 96, 14, '#0f182b');
  const send = ctx.createLinearGradient(0, 1788, 0, 1884);
  send.addColorStop(0, '#7db7dc');
  send.addColorStop(1, '#3d6f9f');
  box(ctx, 764, 1784, 290, 104, 16, send);
  write(ctx, 'Kirim', 909, 1838, `400 56px ${UI}`, '#fff', 'center');
  stamp(ctx, W, 1752);
}

/* ---------- Teks di laptop ---------- */

function flatScreen(text) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1800;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3f3f1';
  ctx.fillRect(0, 0, 1080, 1800);

  /* bilah alat generik */
  ctx.fillStyle = '#e4e6ea';
  ctx.fillRect(0, 0, 1080, 270);
  ['Referensi', 'Tinjau', 'Lihat', 'Alat'].forEach((t, i) => write(ctx, t, 500 + i * 160, 50, `500 34px ${UI}`, '#3b3f4a'));
  write(ctx, 'A', 120, 160, `700 70px ${UI}`, '#2a2d36', 'center');
  box(ctx, 92, 205, 58, 12, 2, '#3b4cc0');
  box(ctx, 200, 118, 90, 110, 8, '#cfd2d9');
  write(ctx, 'A', 245, 172, `700 66px ${UI}`, '#2a2d36', 'center');
  for (let k = 0; k < 5; k++)
    for (let l = 0; l < 4; l++) box(ctx, 350 + k * 112 + (k === 1 ? 9 : k === 2 ? 18 : 0) * (l % 2), 132 + l * 24, l % 2 && k < 3 ? 48 : 66, 8, 3, '#3a3e49');

  /* cari ukuran huruf yang pas */
  const words = text.trim().toUpperCase() || ' ';
  let size = 250;
  let lines;
  const manual = words.includes('\n'); /* Enter dari pengguna menentukan barisnya */
  const stretch = 1.4; /* huruf dibuat tinggi seperti difoto miring */
  for (; size > 70; size -= 4) {
    ctx.font = `700 ${size}px ${TALL}`;
    lines = manual ? words.split('\n') : wrap(ctx, words, 920);
    if (lines.length * size * 1.1 * stretch <= 1160 && lines.every((l) => ctx.measureText(l).width <= 940)) break;
  }
  const step = size * 1.1 * stretch;
  lines.forEach((l, i) => {
    ctx.save();
    ctx.translate(540, 870 - ((lines.length - 1) * step) / 2 + i * step);
    ctx.scale(1, stretch);
    const font = `700 ${size}px ${TALL}`;
    write(ctx, l, -4, 0, font, 'rgba(40,80,220,.45)', 'center', 960);
    write(ctx, l, 4, 0, font, 'rgba(230,140,30,.35)', 'center', 960);
    write(ctx, l, 0, 0, font, '#1a1a1e', 'center', 960);
    ctx.restore();
  });

  /* bilah tugas generik */
  ctx.fillStyle = '#dce2e9';
  ctx.fillRect(0, 1570, 1080, 230);
  box(ctx, 300, 1625, 420, 110, 55, '#f7f9fc');
  ctx.strokeStyle = '#2b2f38';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(370, 1678, 22, 0, Math.PI * 2);
  ctx.moveTo(386, 1694);
  ctx.lineTo(404, 1712);
  ctx.stroke();
  write(ctx, 'Cari', 430, 1682, `400 56px ${UI}`, '#3b3f4a');
  ['#2f8f83', '#2b2f38', '#e2a93b', '#c2506a'].forEach((color, i) => box(ctx, 760 + i * 80, 1650, 58, 58, 14, color));
  return c;
}

export function renderLaptop(canvas, { text }) {
  const ctx = fresh(canvas);
  ctx.fillStyle = '#0a0b0f';
  ctx.fillRect(0, 0, W, H);

  const top = [40, 150];
  const bottom = [1800, 1320];
  const slope = Math.atan2(bottom[1] - bottom[0], W);
  ctx.save();
  ctx.translate(0, bottom[0] + 50);
  ctx.rotate(slope);
  ['123456789012', 'qwertyuiop[]', 'asdfghjkl;\'↵', 'zxcvbnm,./⇧ '].concat(['', '']).forEach((row, r) => {
    for (let c = -1; c < 12; c++) {
      const x = c * 126 + (r % 3) * 40;
      box(ctx, x, r * 122, 106, 102, 16, '#1a1d26');
      write(ctx, row[c] ?? '', x + 53, r * 122 + 50, `400 42px ${UI}`, '#8d94a8', 'center');
    }
  });
  ctx.restore();

  const flat = flatScreen(text);
  const heights = [bottom[0] - top[0], bottom[1] - top[1]];
  const source = (t) => ((t * heights[1]) / ((1 - t) * heights[0] + t * heights[1])) * flat.width;
  for (let x = 0; x < W; x += 2) {
    const t = x / W;
    const sx = source(t);
    const y = top[0] + (top[1] - top[0]) * t;
    const end = bottom[0] + (bottom[1] - bottom[0]) * t;
    ctx.drawImage(flat, sx, 0, Math.max(0.5, source(Math.min(1, (x + 2) / W)) - sx), flat.height, x, y, 2.6, end - y);
  }

  ctx.strokeStyle = '#14161d';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(-20, bottom[0] + 22);
  ctx.lineTo(W + 20, bottom[1] + 6);
  ctx.stroke();
  const light = ctx.createLinearGradient(0, 0, W, H);
  light.addColorStop(0, 'rgba(255,255,255,.04)');
  light.addColorStop(0.45, 'rgba(10,14,26,.09)');
  light.addColorStop(1, 'rgba(0,0,0,.46)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);
}

/* ---------- Teks grunge ---------- */

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function renderGrunge(canvas, { text }) {
  const ctx = fresh(canvas);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);

  const ink = document.createElement('canvas');
  ink.width = W;
  ink.height = H;
  const pen = ink.getContext('2d');
  const lines = text.toUpperCase().split('\n').slice(0, 8);
  const font = (s) => `900 ${s}px ${HEAVY}`;
  pen.font = font(150);
  const widest = Math.max(1, ...lines.map((l) => pen.measureText(l).width));
  const size = Math.min(152, (150 * 800) / widest);
  const step = size * 1.18;
  pen.font = font(size);
  pen.textBaseline = 'alphabetic';
  const cap = size * 0.72;
  const first = 968 - ((lines.length - 1) * step) / 2 + cap / 2;
  lines.forEach((line, i) => {
    const y = first + i * step;
    let x = (W - pen.measureText(line).width) / 2;
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#000';
    pen.fillText(line, x, y);
    /* potongan ala stensil */
    pen.globalCompositeOperation = 'destination-out';
    for (const ch of line) {
      const w = pen.measureText(ch).width;
      const at = 'DBPR'.includes(ch) ? 0.3 : 'OQCGU0A'.includes(ch) ? 0.5 : 0;
      if (at) {
        pen.fillRect(x + w * at, y - cap - 3, size * 0.045, size * 0.21);
        if (ch !== 'A') pen.fillRect(x + w * at, y - size * 0.18, size * 0.045, size * 0.21);
      }
      x += w;
    }
  });

  /* bintik dan goresan; benih tetap supaya tidak berubah-ubah */
  const next = random(7);
  pen.globalCompositeOperation = 'destination-out';
  const topEdge = first - cap - 10;
  const height = (lines.length - 1) * step + cap + 20;
  for (let i = 0; i < 1300; i++) dot(pen, next() * W, topEdge + next() * height, 0.4 + next() ** 3 * 2.4, '#000');
  for (let i = 0; i < 90; i++) {
    const x = next() * W;
    const y = topEdge + next() * height;
    for (let j = 0; j < 14; j++) dot(pen, x + (next() - 0.5) * 26, y + (next() - 0.5) * 18, 0.6 + next() * 1.7, '#000');
  }
  pen.lineWidth = 1.6;
  pen.strokeStyle = '#000';
  for (let i = 0; i < 150; i++) {
    const x = next() * W;
    const y = topEdge + next() * height;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + 14 + next() * 40, y - 8 - next() * 22);
    pen.stroke();
  }
  ctx.drawImage(ink, 0, 0);
}
