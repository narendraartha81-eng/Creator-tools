/* Kartu streak buatan sendiri, 1080×1920 */
export const W = 1080;
export const H = 1920;
const FONT = 'Inter, -apple-system, "Helvetica Neue", system-ui, sans-serif';

/* campur warna hex dengan putih atau hitam, t = 0..1 */
function mix(hex, other, t) {
  const read = (h, i) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(read(hex, i) * (1 - t) + read(other, i) * t).toString(16).padStart(2, '0')).join('')}`;
}

function flame(ctx, cx, by, w, h, top, bottom) {
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.04, by - h);
  ctx.bezierCurveTo(cx + w * 0.1, by - h * 0.74, cx + w * 0.5, by - h * 0.66, cx + w * 0.5, by - h * 0.34);
  ctx.bezierCurveTo(cx + w * 0.5, by - h * 0.12, cx + w * 0.28, by, cx, by);
  ctx.bezierCurveTo(cx - w * 0.28, by, cx - w * 0.5, by - h * 0.12, cx - w * 0.5, by - h * 0.36);
  ctx.bezierCurveTo(cx - w * 0.5, by - h * 0.52, cx - w * 0.38, by - h * 0.64, cx - w * 0.26, by - h * 0.72);
  ctx.bezierCurveTo(cx - w * 0.24, by - h * 0.62, cx - w * 0.18, by - h * 0.56, cx - w * 0.1, by - h * 0.54);
  ctx.bezierCurveTo(cx - w * 0.16, by - h * 0.76, cx - w * 0.08, by - h * 0.92, cx + w * 0.04, by - h);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, by - h, 0, by);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function avatar(ctx, x, y, r, photo) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.18)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  circle(ctx, x, y, r + 12, '#fff');
  ctx.restore();
  ctx.save();
  circle(ctx, x, y, r, '#e4e4e7');
  ctx.clip();
  if (photo) {
    const s = Math.max((r * 2) / photo.width, (r * 2) / photo.height);
    ctx.drawImage(photo, x - (photo.width * s) / 2, y - (photo.height * s) / 2, photo.width * s, photo.height * s);
  } else {
    circle(ctx, x, y - r * 0.2, r * 0.38, '#9ca3af');
    circle(ctx, x, y + r * 0.95, r * 0.72, '#9ca3af');
  }
  ctx.restore();
}

function write(ctx, text, x, y, size, color, weight, max) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y, max);
}

export function renderStreak(canvas, o) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const deep = mix(o.color, '#000000', 0.45);

  const back = ctx.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, mix(o.color, '#ffffff', 0.86));
  back.addColorStop(1, mix(o.color, '#ffffff', 0.7));
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(540, 810, 40, 540, 810, 520);
  glow.addColorStop(0, 'rgba(255,255,255,.9)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 290, W, 1040);

  write(ctx, o.headline, 540, 210, 54, deep, 600, 960);
  write(ctx, `@${o.name.replace(/^@+/, '')}`, 540, 350, 118, '#17131f', 700, 960);

  flame(ctx, 540, 1070, 440, 600, mix(o.color, '#000000', 0.12), mix(o.color, '#ffffff', 0.3));
  flame(ctx, 540, 1040, 250, 340, mix(o.color, '#ffffff', 0.4), mix(o.color, '#ffffff', 0.68));
  flame(ctx, 540, 1018, 110, 150, mix(o.color, '#ffffff', 0.82), '#ffffff');
  avatar(ctx, 180, 850, 120, o.left);
  avatar(ctx, 900, 850, 120, o.right);

  write(ctx, o.days, 540, 1385, 320, deep, 700, 960);
  write(ctx, 'hari ngobrol beruntun', 540, 1475, 52, '#17131f', 600, 960);

  [[70, o.messages, 'pesan terkirim'], [555, o.friend, 'hari berteman']].forEach(([x, value, label]) => {
    ctx.beginPath();
    ctx.roundRect(x, 1580, 455, 230, 44);
    ctx.fillStyle = 'rgba(255,255,255,.82)';
    ctx.fill();
    write(ctx, value, x + 227, 1700, 92, deep, 700, 400);
    write(ctx, label, x + 227, 1765, 38, '#4b4556', 500, 400);
  });
}
