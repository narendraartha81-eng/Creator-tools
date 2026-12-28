/* Obrolan dua arah dengan tampilan "Relic Chat" sendiri, bukan tiruan aplikasi pesan mana pun.
   Tulisan penanda menyatu dengan latar supaya gambar tidak dikira tangkapan layar asli. */
export const W = 1080;
export const H = 1920;
const FONT = 'Inter, -apple-system, "Helvetica Neue", system-ui, sans-serif';
const ACCENT = '#e4572e';

function box(ctx, x, y, w, h, r, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function write(ctx, text, x, y, size, color, weight = 400, align = 'left', max) {
  ctx.font = `${weight} ${size}px ${FONT}`;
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
  return lines.slice(0, 8);
}

function watermark(ctx) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.45);
  for (let row = -8; row <= 8; row++)
    for (let col = -3; col <= 3; col++) write(ctx, 'simulasi · Relic', col * 420 + (row % 2) * 210, row * 170, 34, 'rgba(255,255,255,.075)', 600, 'center');
  ctx.restore();
}

export function renderDuo(canvas, { name, status, avatar, messages }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#17131f';
  ctx.fillRect(0, 0, W, H);

  /* pesan: kalau kepanjangan, yang tampil yang paling baru */
  ctx.font = `400 44px ${FONT}`;
  const bubbles = messages.map((m) => {
    ctx.font = `400 44px ${FONT}`;
    const lines = wrap(ctx, m.text.trim(), 700);
    const text = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.font = `400 28px ${FONT}`;
    const stampWidth = ctx.measureText(m.time).width;
    return { ...m, lines, w: Math.max(text, stampWidth) + 68, h: lines.length * 58 + 82 };
  });
  const top = 350;
  const bottom = 1720;
  let first = bubbles.length;
  let total = 0;
  while (first > 0 && total + bubbles[first - 1].h + 18 <= bottom - top) total += bubbles[--first].h + 18;

  let y = top;
  for (const b of bubbles.slice(first)) {
    const x = b.me ? W - 40 - b.w : 40;
    box(ctx, x, y, b.w, b.h, b.me ? [40, 40, 10, 40] : [40, 40, 40, 10], b.me ? ACCENT : '#2e2739');
    b.lines.forEach((l, i) => write(ctx, l, x + 34, y + 47 + i * 58, 44, '#fff'));
    write(ctx, b.time, x + b.w - 30, y + b.h - 30, 28, 'rgba(255,255,255,.7)', 400, 'right');
    y += b.h + 18;
  }
  watermark(ctx);

  ctx.fillStyle = '#221c2d';
  ctx.fillRect(0, 0, W, 230);
  ctx.save();
  ctx.beginPath();
  ctx.arc(115, 118, 68, 0, Math.PI * 2);
  ctx.fillStyle = '#e4e4e7';
  ctx.fill();
  ctx.clip();
  if (avatar) {
    const s = Math.max(136 / avatar.width, 136 / avatar.height);
    ctx.drawImage(avatar, 115 - (avatar.width * s) / 2, 118 - (avatar.height * s) / 2, avatar.width * s, avatar.height * s);
  } else {
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.arc(115, 104, 26, 0, Math.PI * 2);
    ctx.arc(115, 185, 50, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  write(ctx, name, 215, 94, 50, '#fff', 700, 'left', 540);
  write(ctx, status, 215, 154, 34, '#a69db8', 400, 'left', 540);
  write(ctx, 'Relic Chat', W - 44, 118, 38, ACCENT, 700, 'right');

  box(ctx, 34, 1756, 884, 116, 58, '#2a2336');
  write(ctx, 'Tulis pesan', 88, 1816, 40, '#8f86a3');
  box(ctx, 934, 1756, 116, 116, 58, ACCENT);
  ctx.beginPath();
  ctx.moveTo(972, 1784);
  ctx.lineTo(1022, 1814);
  ctx.lineTo(972, 1844);
  ctx.lineTo(984, 1814);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
}
