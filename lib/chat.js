/* Stiker kutipan chat bergaya iPhone, digambar di kanvas */
export const CHAT_W = 680;
export const CHAT_H = 1190;
const SCALE = 1080 / CHAT_W;
export const OUT_W = 1080;
export const OUT_H = Math.round(CHAT_H * SCALE);

const FONT = '-apple-system, "SF Pro Text", Inter, "Helvetica Neue", system-ui, sans-serif';
const EMOJI = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const MENU = [
  ['Beri Bintang', 'star'], ['Balas', 'reply'], ['Teruskan', 'forward'], ['Salin', 'copy'],
  ['Ucapkan', 'speak'], ['Laporkan', 'report'], ['Hapus', 'trash'],
];
/* Label tetap agar gambar tidak disangka tangkapan layar asli */
const MARK = 'chat buatan · Creator Tools';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fill(ctx, x, y, w, h, r, color) {
  rounded(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

/* Bentuk buram: hanya bayangannya yang terlihat (jalan juga di Safari) */
function soft(ctx, x, y, w, h, color, blur = 22) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * SCALE;
  ctx.shadowOffsetX = 3000 * SCALE;
  fill(ctx, x - 3000, y, w, h, Math.min(22, h / 2), '#000');
  ctx.restore();
}

function background(ctx) {
  ctx.fillStyle = '#0c0d0e';
  ctx.fillRect(0, 0, CHAT_W, CHAT_H);
  const gray = 'rgba(70,72,76,.62)';
  const green = 'rgba(14,92,70,.72)';
  [
    [22, 48, 190, 44, gray], [22, 110, 370, 46, gray], [148, 186, 512, 78, green], [22, 296, 138, 44, gray],
    [22, 358, 305, 46, gray], [276, 434, 384, 46, green], [206, 500, 454, 46, green], [500, 566, 160, 118, green],
    [22, 712, 210, 46, gray], [22, 850, 500, 68, gray], [450, 946, 210, 46, green], [258, 1012, 402, 46, green],
    [22, 1096, 250, 52, gray], [610, 1100, 60, 60, gray],
  ].forEach(([x, y, w, h, c]) => {
    soft(ctx, x, y, w, h, c);
    soft(ctx, x + 18, y + h / 2 - 5, w * 0.6, 10, 'rgba(255,255,255,.14)', 12);
  });
}

function statusBar(ctx, { carrier, clock, battery }) {
  ctx.textBaseline = 'alphabetic';
  [7, 11, 15, 19].forEach((h, i) => fill(ctx, 19 + i * 6, 35 - h, 4.5, h, 1.5, '#fff'));
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = `500 16px ${FONT}`;
  ctx.fillText(carrier.slice(0, 18), 46, 33);
  ctx.textAlign = 'center';
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText(clock.slice(0, 5), CHAT_W / 2, 33);
  ctx.textAlign = 'right';
  ctx.font = `500 16px ${FONT}`;
  ctx.fillText(`${battery}%`, 624, 34);
  rounded(ctx, 631, 21, 27, 15, 4);
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  fill(ctx, 659.5, 26, 2.5, 5, 1, 'rgba(255,255,255,.65)');
  const level = battery <= 20 ? '#ff453a' : battery <= 30 ? '#ffd60a' : '#fff';
  fill(ctx, 633.5, 23.5, Math.max(2, (22 * battery) / 100), 10, 2, level);
}

/* Pecah teks jadi baris, termasuk kata yang sangat panjang */
function wrap(ctx, text, max, limit) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/ +/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= max) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      const chars = globalThis.Intl?.Segmenter ? Array.from(new Intl.Segmenter().segment(word), (s) => s.segment) : Array.from(word);
      for (const ch of chars) {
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
    lines[limit - 1] = `${lines[limit - 1].slice(0, -2)}…`;
  }
  return lines;
}

function bubble(ctx, text, time, bottom) {
  const x = 22;
  const max = 470;
  const lineHeight = 31;
  ctx.font = `400 24px ${FONT}, ${EMOJI}`;
  const lines = wrap(ctx, text.trim() || ' ', max, 10);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const last = ctx.measureText(lines[lines.length - 1]).width;
  ctx.font = `400 17px ${FONT}`;
  const timeWidth = ctx.measureText(time).width;
  const sameLine = last + 22 + timeWidth <= max;
  const width = Math.max(widest, sameLine ? last + 22 + timeWidth : timeWidth) + 34;
  const height = lines.length * lineHeight + (sameLine ? 29 : 51);
  const y = bottom - height;

  fill(ctx, x, y, width, height, 24, '#3a3a3c');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = `400 24px ${FONT}, ${EMOJI}`;
  lines.forEach((l, i) => ctx.fillText(l, x + 18, y + 38 + i * lineHeight));
  ctx.textAlign = 'right';
  ctx.fillStyle = '#98989f';
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText(time, x + width - 15, y + height - 11);
  return y;
}

function reactions(ctx, y) {
  fill(ctx, 38, y, 406, 80, 40, 'rgba(38,39,41,.97)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `42px ${EMOJI}`;
  REACTIONS.forEach((e, i) => ctx.fillText(e, 86 + i * 62, y + 43));
  ctx.textBaseline = 'alphabetic';
}

function icon(ctx, name, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = name === 'trash' ? '#ff453a' : '#fff';
  ctx.beginPath();
  if (name === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 7 : 16;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 1);
    }
    ctx.closePath();
  } else if (name === 'reply' || name === 'forward') {
    if (name === 'forward') ctx.scale(-1, 1);
    ctx.moveTo(-3, -13);
    ctx.lineTo(-16, -2);
    ctx.lineTo(-3, 9);
    ctx.lineTo(-3, 3);
    ctx.quadraticCurveTo(10, 2, 17, 14);
    ctx.quadraticCurveTo(16, -7, -3, -7);
    ctx.closePath();
  } else if (name === 'copy') {
    rounded(ctx, -12, -6, 18, 18, 4);
    ctx.moveTo(-5, -6);
    ctx.arcTo(-5, -13, 13, -13, 4);
    ctx.arcTo(13, -13, 13, 5, 4);
    ctx.arcTo(13, 5, 6, 5, 4);
    ctx.lineTo(6, 5);
  } else if (name === 'speak') {
    ctx.moveTo(-10, 8);
    ctx.arcTo(-15, 8, -15, -12, 5);
    ctx.arcTo(-15, -12, 15, -12, 5);
    ctx.arcTo(15, -12, 15, 8, 5);
    ctx.arcTo(15, 8, -2, 8, 5);
    ctx.lineTo(-1, 8);
    ctx.lineTo(-10, 16);
    ctx.closePath();
  } else if (name === 'report') {
    ctx.moveTo(0, -13);
    ctx.lineTo(16, 12);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 3);
    ctx.moveTo(0, 7.5);
    ctx.lineTo(0, 7.6);
  } else {
    ctx.moveTo(-13, -10);
    ctx.lineTo(13, -10);
    ctx.moveTo(-5, -10);
    ctx.lineTo(-4, -15);
    ctx.lineTo(4, -15);
    ctx.lineTo(5, -10);
    ctx.moveTo(-10, -10);
    ctx.lineTo(-9, 14);
    ctx.lineTo(9, 14);
    ctx.lineTo(10, -10);
    [-4, 0, 4].forEach((dx) => {
      ctx.moveTo(dx, -4);
      ctx.lineTo(dx, 8);
    });
  }
  ctx.stroke();
  ctx.restore();
}

function menu(ctx, top) {
  const row = 76;
  fill(ctx, 20, top, 420, row * MENU.length, 20, 'rgba(37,37,39,.97)');
  MENU.forEach(([label, name], i) => {
    const y = top + i * row;
    if (i) fill(ctx, 40, y, 381, 1, 0.5, 'rgba(255,255,255,.1)');
    ctx.textAlign = 'left';
    ctx.fillStyle = name === 'trash' ? '#ff453a' : '#fff';
    ctx.font = `400 23px ${FONT}`;
    ctx.fillText(label, 48, y + 46);
    icon(ctx, name, 400, y + 38);
  });
}

export function renderChat(canvas, options) {
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  background(ctx);
  statusBar(ctx, options);
  const menuTop = 640;
  const bubbleTop = bubble(ctx, options.text, options.time.slice(0, 5), menuTop - 46);
  reactions(ctx, bubbleTop - 96);
  menu(ctx, menuTop);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.font = `500 16px ${FONT}`;
  ctx.fillText(MARK, 438, menuTop - 16);
}
