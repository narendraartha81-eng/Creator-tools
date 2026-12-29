/* Chat "tekan lama": reaksi, pesan, dan menu. Koordinat mengikuti contoh 736×1308 */
import { stamp } from './stamp';

export const LP_W = 1080;
export const LP_H = 1920;
const S = LP_W / 736;
const FONT = '-apple-system, "SF Pro Text", Inter, Roboto, system-ui, sans-serif';
const EMOJI = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
const MENU = [
  ['Balas', 'reply', 674], ['Teruskan', 'forward', 751], ['Salin', 'copy', 829], ['Tambah teks ke catatan', 'note', 906],
  ['Beri bintang', 'star', 983], ['Hapus', 'trash', 1061], ['Lainnya...', 'more', 1151],
];

function fill(ctx, x, y, w, h, r, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

/* gumpalan buram: hanya bayangannya yang tampak */
function soft(ctx, x, y, w, h, color, blur = 34) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * S;
  ctx.shadowOffsetX = 3000 * S;
  fill(ctx, x - 3000, y, w, h, Math.min(30, h / 2), '#000');
  ctx.restore();
}

function wrap(ctx, text, max) {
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
  return lines.slice(0, 5);
}

function icon(ctx, name, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = name === 'trash' ? '#ee7b80' : '#f4f5f5';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  if (name === 'reply' || name === 'forward') {
    if (name === 'forward') ctx.scale(-1, 1);
    ctx.moveTo(-2, -12);
    ctx.lineTo(-14, -2);
    ctx.lineTo(-2, 9);
    ctx.lineTo(-2, 3);
    ctx.quadraticCurveTo(9, 2, 15, 12);
    ctx.quadraticCurveTo(14, -7, -2, -7);
    ctx.closePath();
  } else if (name === 'copy') {
    ctx.roundRect(-13, -8, 19, 24, 4);
    ctx.moveTo(-7, -8);
    ctx.lineTo(-7, -15);
    ctx.lineTo(5, -15);
    ctx.lineTo(13, -7);
    ctx.lineTo(13, 9);
    ctx.lineTo(6, 9);
    ctx.moveTo(5, -15);
    ctx.lineTo(5, -7);
    ctx.lineTo(13, -7);
  } else if (name === 'note') {
    ctx.roundRect(-17, -13, 29, 25, 3);
    ctx.fillRect(-17, -13, 29, 7);
    [-1, 5].forEach((dy) => {
      ctx.moveTo(-11, dy);
      ctx.lineTo(3, dy);
    });
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, 9, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = '#333938';
    ctx.moveTo(6, 9);
    ctx.lineTo(16, 9);
    ctx.moveTo(11, 4);
    ctx.lineTo(11, 14);
  } else if (name === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 6.5 : 16;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 1);
    }
    ctx.closePath();
  } else if (name === 'trash') {
    ctx.moveTo(-13, -10);
    ctx.lineTo(13, -10);
    ctx.moveTo(-5, -10);
    ctx.lineTo(-4, -15);
    ctx.lineTo(4, -15);
    ctx.lineTo(5, -10);
    ctx.moveTo(-10, -10);
    ctx.lineTo(-8, 14);
    ctx.lineTo(8, 14);
    ctx.lineTo(10, -10);
    [-4, 4].forEach((dx) => {
      ctx.moveTo(dx, -4);
      ctx.lineTo(dx, 8);
    });
  } else {
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    [-6, 0, 6].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(dx, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
  }
  ctx.stroke();
  ctx.restore();
}

export function renderLongPress(canvas, { text, time }) {
  canvas.width = LP_W;
  canvas.height = LP_H;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = '#191a1a';
  ctx.fillRect(0, 0, 736, 1310);

  soft(ctx, 45, 55, 505, 215, 'rgba(72,73,73,.8)');
  soft(ctx, 90, 110, 380, 40, 'rgba(110,112,112,.3)');
  soft(ctx, 90, 180, 420, 40, 'rgba(110,112,112,.3)');
  soft(ctx, 330, 345, 90, 30, 'rgba(80,82,82,.6)');
  soft(ctx, 200, 372, 500, 128, 'rgba(34,82,62,.75)');
  soft(ctx, 40, 610, 470, 200, 'rgba(66,68,68,.6)');
  soft(ctx, 470, 735, 240, 350, 'rgba(42,94,72,.85)');
  soft(ctx, 185, 1236, 525, 90, 'rgba(42,100,76,.85)', 26);
  soft(ctx, 148, -16, 44, 40, 'rgba(30,80,125,.9)', 14);

  /* pesan */
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `400 26px ${FONT}, ${EMOJI}`;
  const lines = wrap(ctx, text.trim() || ' ', 492);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const last = ctx.measureText(lines[lines.length - 1]).width;
  ctx.font = `400 18px ${FONT}`;
  const stampTime = time.slice(0, 5);
  const timeWidth = ctx.measureText(stampTime).width;
  const same = last + 30 + timeWidth <= 492;
  const width = Math.max(widest, same ? last + 30 + timeWidth : timeWidth) + 32;
  const height = lines.length * 36.5 + (same ? 18 : 44);
  const top = 611 - height;
  fill(ctx, 32, top, width, height, 24, '#212524');
  ctx.fillStyle = '#f6f7f7';
  ctx.font = `400 26px ${FONT}, ${EMOJI}`;
  lines.forEach((l, i) => ctx.fillText(l, 48, top + 37 + i * 36.5));
  ctx.fillStyle = '#a3a7a7';
  ctx.font = `400 18px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(stampTime, 32 + width - 15, 599);

  /* bilah reaksi mengikuti tinggi pesan */
  const bar = top - 123;
  fill(ctx, 30, bar, 603, 100, 50, '#272b2a');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `49px ${EMOJI}`;
  ['👍', '❤️', '😂', '😮', '😢', '🙏'].forEach((e, i) => ctx.fillText(e, 81 + i * 76.8, bar + 52));
  ctx.save();
  ctx.beginPath();
  ctx.rect(505, bar, 46, 100);
  ctx.clip();
  ctx.fillText('😝', 542, bar + 52);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(582, bar + 49, 29, 0, Math.PI * 2);
  ctx.fillStyle = '#4a4e4d';
  ctx.fill();
  ctx.strokeStyle = '#d3d6d6';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(569, bar + 49);
  ctx.lineTo(595, bar + 49);
  ctx.moveTo(582, bar + 36);
  ctx.lineTo(582, bar + 62);
  ctx.stroke();

  /* menu */
  fill(ctx, 30, 636, 457, 553, 26, 'rgba(56,61,60,.82)');
  ctx.fillStyle = 'rgba(8,10,10,.5)';
  ctx.fillRect(30, 1099, 457, 13);
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  [712, 790, 867, 945, 1022].forEach((y) => ctx.fillRect(30, y, 457, 1.2));
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  MENU.forEach(([label, name, y]) => {
    ctx.fillStyle = name === 'trash' ? '#ee7b80' : '#f4f5f5';
    ctx.font = `400 26.5px ${FONT}`;
    ctx.fillText(label, 59, y + 9);
    icon(ctx, name, 436, y);
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  stamp(ctx, LP_W, LP_H);
}
