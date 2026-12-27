/* Simulasi balasan catatan ala video JJ, 1080×1920 */
import { stamp } from './stamp';

export const W = 1080;
export const H = 1920;
const FONT = 'Inter, -apple-system, "Helvetica Neue", system-ui, sans-serif';

export const DEFAULTS = {
  v1: { name: 'kamu', time: '32 detik', note: '"mengunjungi profil anda"', reply: 'kenapa? kangen ya??', tilt: 6 },
  v2: { name: '✨', time: '3 detik', note: 'masa semanis ini kamu ga minat..', reply: '', tilt: 10 },
};

/* posisi tiap versi, diukur dari contoh (sebelum dimiringkan) */
const STYLE = {
  v1: { bubble: '#2b304d', size: 44, max: 570, pad: 50, avatar: [308, 996, 112], head: [600, 824, 40], input: 1220, words: [150, 610, 1447], wordList: ['Aku', 'Kangen'], key: { y: 1610, step: 135, w: 120, h: 155, x: -17 } },
  v2: { bubble: '#a80f58', size: 54, max: 480, pad: 55, avatar: [266, 1012, 125], head: [528, 808, 46], input: 1252, words: [90, 540, 1535], wordList: ['aku', 'saya'], key: { y: 1720, step: 154, w: 138, h: 166, x: -170 } },
};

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

function write(ctx, text, x, y, size, color, weight = 400, align = 'center', max) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, max);
}

function wrap(ctx, text, max, limit) {
  const lines = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(/ +/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= max) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const ch of Array.from(word)) {
        if (line && ctx.measureText(line + ch).width > max) {
          lines.push(line);
          line = '';
        }
        line += ch;
      }
    }
    lines.push(line);
  }
  if (lines.length > limit) {
    lines.length = limit;
    lines[limit - 1] = `${lines[limit - 1].slice(0, -1)}…`;
  }
  return lines;
}

function person(ctx, x, y, r, photo) {
  ctx.save();
  dot(ctx, x, y, r, '#f4f5f8');
  ctx.clip();
  if (photo) {
    const s = Math.max((r * 2) / photo.width, (r * 2) / photo.height);
    ctx.drawImage(photo, x - (photo.width * s) / 2, y - (photo.height * s) / 2, photo.width * s, photo.height * s);
  } else {
    dot(ctx, x, y - r * 0.2, r * 0.38, '#8b8fa8');
    dot(ctx, x, y + r * 0.95, r * 0.72, '#8b8fa8');
  }
  ctx.restore();
}

function smallNote(ctx, x, y, text, color) {
  ctx.font = `400 36px ${FONT}`;
  const lines = wrap(ctx, text, 270, 3);
  const h = 60 + lines.length * 44;
  box(ctx, x - 165, y - h, 330, h, 52, color);
  dot(ctx, x - 90, y + 14, 14, color);
  lines.forEach((l, i) => write(ctx, l, x, y - h + 52 + i * 44, 36, '#f1f2f8'));
}

function topRow(ctx, version, o, s) {
  ctx.save();
  ctx.globalAlpha = 0.52;
  if (version === 'v1') {
    smallNote(ctx, 110, 345, 'lagi gabut nih...', s.bubble);
    person(ctx, 110, 460, 130);
    write(ctx, 'Catatan Anda', 110, 630, 38, '#eceefa');
    write(ctx, 'Lokasi nonaktif', 110, 686, 34, '#eceefa', 600);
    smallNote(ctx, 500, 345, o.note, s.bubble);
    person(ctx, 500, 460, 130, o.avatar);
    dot(ctx, 595, 552, 22, '#17c964');
    write(ctx, o.name, 500, 630, 38, '#eceefa', 400, 'center', 300);
    dot(ctx, 858, 470, 130, '#2f4a86');
    write(ctx, 'Peta', 858, 630, 38, '#eceefa');
  } else {
    smallNote(ctx, 365, 95, o.note, s.bubble);
    person(ctx, 365, 225, 148, o.avatar);
    dot(ctx, 475, 328, 26, '#17c964');
    write(ctx, o.name, 362, 420, 46, '#eceefa', 400, 'center', 300);
    smallNote(ctx, 805, 95, '♫ diputar ulang', '#2b304d');
    person(ctx, 805, 232, 148);
    write(ctx, 'teman', 805, 428, 42, '#eceefa');
  }
  ctx.restore();
}

function keyboard(ctx, k) {
  ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach((row, r) => {
    [...row].forEach((letter, i) => {
      const x = k.x + (i + r * 0.5 + (r === 2 ? 0.5 : 0)) * k.step;
      const y = k.y + r * (k.h + 28);
      box(ctx, x - k.w / 2, y - k.h / 2, k.w, k.h, 26, '#2e3355');
      write(ctx, letter, x, y, k.step * 0.56, '#eef0fb');
    });
  });
}

export function renderNoteChat(canvas, version, o) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const s = STYLE[version];
  const back = ctx.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, '#3b3f69');
  back.addColorStop(0.4, '#22264a');
  back.addColorStop(1, '#15182d');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(540, 1000);
  ctx.rotate((-o.tilt * Math.PI) / 180);
  ctx.translate(-540, -1000);

  topRow(ctx, version, o, s);
  ctx.fillStyle = 'rgba(16,18,36,.6)';
  ctx.fillRect(-500, 665, 2100, 1800);
  const [hx, hy, hs] = s.head;
  box(ctx, hx - 60, hy - 76, 120, 9, 5, '#b9bdd6');
  write(ctx, `${o.name} · ${o.time}`, hx, hy, hs, '#d3d5ea', 500, 'center', 620);

  const [ax, ay, ar] = s.avatar;
  ctx.font = `400 ${s.size}px ${FONT}`;
  const lines = wrap(ctx, o.note, s.max, 4);
  const width = Math.max(150, ...lines.map((l) => ctx.measureText(l).width)) + s.pad * 2;
  const step = s.size * 1.22;
  const height = lines.length * step + s.size * 1.55;
  const left = ax + ar - 12;
  person(ctx, ax, ay, ar, o.avatar);
  box(ctx, left, ay - height / 2, width, height, Math.min(76, height / 2), s.bubble);
  dot(ctx, left + 10, ay - 4, 24, s.bubble);
  dot(ctx, ax + ar * 0.66, ay - ar * 0.24, 15, s.bubble);
  lines.forEach((l, i) => write(ctx, l, left + s.pad, ay - ((lines.length - 1) * step) / 2 + i * step, s.size, '#fff', 400, 'left'));
  dot(ctx, ax + ar * 0.72, ay + ar * 0.72, 32, '#1b1e37');
  dot(ctx, ax + ar * 0.72, ay + ar * 0.72, 23, '#17c964');

  /* kolom balasan */
  ctx.fillStyle = '#262b49';
  ctx.fillRect(-500, s.input - 72, 2100, 144);
  const room = version === 'v2' ? 610 : 960;
  ctx.font = `400 52px ${FONT}`;
  if (o.reply) {
    let shown = Array.from(o.reply);
    while (shown.length > 1 && ctx.measureText(shown.join('')).width > room) shown = shown.slice(1);
    const text = shown.join('');
    write(ctx, text, 36, s.input, 52, '#f4f5fc', 400, 'left');
    box(ctx, 42 + ctx.measureText(text).width, s.input - 32, 6, 64, 3, '#4f6ef7');
  } else {
    write(ctx, `Balas ke ${o.name}`, 36, s.input, 52, '#9b9fbc', 400, 'left', room);
  }
  if (version === 'v2') ['🥺', '🎀', '😭'].forEach((e, i) => write(ctx, e, 730 + i * 140, s.input, 82, '#fff'));

  const [w1, w2, wy] = s.words;
  write(ctx, s.wordList[0], w1, wy, 56, '#e4e6f5', 400, 'left');
  write(ctx, s.wordList[1], w2, wy, 56, '#e4e6f5', 400, 'left');
  [w2 - 130, w2 + 300].forEach((x) => box(ctx, x, wy - 55, 3, 110, 1, 'rgba(255,255,255,.14)'));
  keyboard(ctx, s.key);
  ctx.restore();

  stamp(ctx, W, H);
}
