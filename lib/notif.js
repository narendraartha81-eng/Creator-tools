/* Meme notifikasi di layar kunci (9:16). Penanda simulasi ada di pojok kanan bawah. */
import { stamp } from './stamp';

export const W = 1080;
export const H = 1920;
const FONT = 'Inter, -apple-system, "Helvetica Neue", system-ui, sans-serif';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function background(ctx, wallpaper) {
  ctx.fillStyle = '#0b0b0b';
  ctx.fillRect(0, 0, W, H);
  if (wallpaper) {
    const s = Math.max(W / wallpaper.width, H / wallpaper.height);
    ctx.drawImage(wallpaper, (W - wallpaper.width * s) / 2, (H - wallpaper.height * s) / 2, wallpaper.width * s, wallpaper.height * s);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.fillRect(0, 0, W, H);
    return;
  }
  [[900, 450, 260, 0.8], [700, 640, 250, 0.36], [260, 240, 230, 0.1]].forEach(([x, y, r, a]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.45, `rgba(255,255,255,${a * 0.35})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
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
    lines[limit - 1] = `${lines[limit - 1].slice(0, -2)}…`;
  }
  return lines;
}

function avatar(ctx, x, y) {
  ctx.save();
  circle(ctx, x, y, 50, '#e4e4e7');
  ctx.clip();
  circle(ctx, x, y - 13, 18, '#8e8e93');
  circle(ctx, x, y + 49, 36, '#8e8e93');
  ctx.restore();
  /* lencana pesan umum, sengaja bukan logo aplikasi */
  circle(ctx, x + 35, y + 34, 25, '#262626');
  circle(ctx, x + 35, y + 34, 21, '#6b6b70');
  ctx.fillStyle = '#fff';
  rounded(ctx, x + 24, y + 25, 22, 16, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 38);
  ctx.lineTo(x + 26, y + 46);
  ctx.lineTo(x + 36, y + 40);
  ctx.fill();
}

export function renderNotif(canvas, { clock, items, wallpaper }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  background(ctx, wallpaper);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.font = `700 290px ${FONT}`;
  ctx.fillStyle = wallpaper ? 'rgba(255,255,255,.7)' : 'rgba(84,84,86,.94)';
  ctx.fillText(clock.slice(0, 5), W / 2, 404, 960);

  /* banyak notif: tiap kartu dipendekkan supaya semuanya muat */
  const limit = items.length > 3 ? 2 : 4;
  let y = 662;
  for (const { name, text, when } of items) {
    ctx.textAlign = 'left';
    ctx.font = `400 42px ${FONT}`;
    const lines = wrap(ctx, text.trim(), 790, limit);
    const h = 170 + (lines.length - 1) * 52;
    rounded(ctx, 42, y, 996, h, 44);
    ctx.fillStyle = 'rgba(40,40,42,.93)';
    ctx.fill();
    avatar(ctx, 124, y + 80);

    ctx.fillStyle = '#fff';
    ctx.font = `600 42px ${FONT}`;
    ctx.fillText(name.slice(0, 28), 201, y + 65, 620);
    ctx.font = `400 42px ${FONT}`;
    lines.forEach((l, i) => ctx.fillText(l, 201, y + 116 + i * 52));

    ctx.textAlign = 'right';
    ctx.fillStyle = '#8e8e93';
    ctx.font = `400 32px ${FONT}`;
    ctx.fillText(when.slice(0, 10), 996, y + 63, 170);
    y += h + 18;
  }
  stamp(ctx, W, H);
}
