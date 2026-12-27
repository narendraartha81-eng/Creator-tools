/* Bahan JJ: kartu thumbnail video di tengah, latar buram di atas dan bawah (9:16) */
export const W = 1080;
export const H = 1920;
export const THUMB = { y: 590, h: 608 };
const FONT = 'Roboto, "Plus Jakarta Sans", system-ui, sans-serif';
const cache = new WeakMap();

function cover(ctx, img, x, y, w, h, shift = 0.5) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) * shift, (img.height - sh) * shift, sw, sh, x, y, w, h);
}

function boxBlur(data, w, h, r, horizontal) {
  const src = data.slice();
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const step = horizontal ? 4 : w * 4;
  const next = horizontal ? w * 4 : 4;
  for (let l = 0; l < lines; l++) {
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) sum += src[l * next + Math.min(len - 1, Math.max(0, i + k)) * step + c];
        data[l * next + i * step + c] = sum / (2 * r + 1);
      }
    }
  }
}

/* Buram dibuat manual supaya hasilnya sama di semua HP */
function blurred(img) {
  if (!cache.has(img)) {
    const c = document.createElement('canvas');
    c.width = 108;
    c.height = 192;
    const ctx = c.getContext('2d');
    cover(ctx, img, 0, 0, c.width, c.height);
    const pixels = ctx.getImageData(0, 0, c.width, c.height);
    for (let pass = 0; pass < 2; pass++) {
      boxBlur(pixels.data, c.width, c.height, 4, true);
      boxBlur(pixels.data, c.width, c.height, 4, false);
    }
    ctx.putImageData(pixels, 0, 0);
    cache.set(img, c);
  }
  return cache.get(img);
}

export function placeholder() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = THUMB.h;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#18233f');
  sky.addColorStop(0.65, '#8a5a3c');
  sky.addColorStop(1, '#1c3a2a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.font = `400 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Pilih gambar dari galeri', W / 2, THUMB.h * 0.62);
  return c;
}

function wrap(ctx, text, max) {
  const out = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > max) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

function clip(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  const chars = Array.from(text);
  while (chars.length && ctx.measureText(`${chars.join('')}…`).width > max) chars.pop();
  return `${chars.join('')}…`;
}

function headline(ctx, text, position) {
  let size = 76;
  let lines = [];
  for (; size >= 34; size -= 2) {
    ctx.font = `900 ${size}px ${FONT}`;
    lines = wrap(ctx, text.toUpperCase(), 1000);
    if (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= 1000)) break;
  }
  lines = lines.slice(0, 3);
  if (!lines.length) return;
  const gap = size * 1.14;
  const block = gap * (lines.length - 1);
  const first =
    position === 'top' ? THUMB.y + 36 + size : position === 'bottom' ? THUMB.y + THUMB.h - 40 - block : THUMB.y + THUMB.h / 2 - block / 2 + size * 0.35;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  lines.forEach((l, i) => {
    const y = first + i * gap;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.7)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.strokeStyle = '#0b0b0b';
    ctx.lineWidth = size * 0.17;
    ctx.strokeText(l, W / 2, y, 1020);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.fillText(l, W / 2, y, 1020);
  });
}

function arrow(ctx, { x, y, flip }) {
  ctx.save();
  ctx.translate(x * W, THUMB.y + y * THUMB.h);
  ctx.scale(flip ? -1.15 : 1.15, 1.15);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-6, -80);
  ctx.lineTo(19, -65);
  ctx.quadraticCurveTo(62, -115, 68, -196);
  ctx.quadraticCurveTo(108, -115, 47, -47);
  ctx.lineTo(72, -30);
  ctx.closePath();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#d9141b';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function info(ctx, { caption, channel, views, age }) {
  const top = THUMB.y + THUMB.h;
  ctx.fillStyle = '#0f0f0f';
  ctx.fillRect(0, top, W, 204);
  ctx.fillStyle = '#ff0000';
  ctx.fillRect(0, top, W, 8);

  const name = channel.trim() || 'Relic';
  ctx.beginPath();
  ctx.arc(74, top + 98, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#d9141b';
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(name.split(/\s+/).slice(0, 2).map((w) => Array.from(w)[0]).join('').toUpperCase(), 74, top + 110);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1f1f1';
  ctx.font = `400 37px ${FONT}`;
  let lines = wrap(ctx, caption.replace(/\n/g, ' '), 850);
  if (lines.length > 2) lines = [lines[0], `${lines.slice(1).join(' ')}`];
  lines = lines.map((l) => clip(ctx, l, 850));
  const first = top + (lines.length > 1 ? 66 : 88);
  lines.forEach((l, i) => ctx.fillText(l, 144, first + i * 45));

  const y = first + (lines.length - 1) * 45 + 48;
  ctx.fillStyle = '#a5a5a5';
  ctx.font = `400 29px ${FONT}`;
  const who = clip(ctx, name, 360);
  ctx.fillText(who, 144, y);
  const x = 144 + ctx.measureText(who).width + 34;
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x + 17, y - 10);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.strokeStyle = '#a5a5a5';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillText(clip(ctx, [views, age].filter(Boolean).join(' · '), 1000 - x), x + 30, y);

  ctx.fillStyle = '#f1f1f1';
  [58, 76, 94].forEach((dy) => {
    ctx.beginPath();
    ctx.arc(1042, top + dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function renderJJ(canvas, o) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  cover(ctx, blurred(o.back || o.image), 0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.fillRect(0, 0, W, H);
  cover(ctx, o.image, 0, THUMB.y, W, THUMB.h, o.shift / 100);
  if (o.arrow.on) arrow(ctx, o.arrow);
  headline(ctx, o.title, o.position);
  info(ctx, o);

  /* Tanda pembuat, tetap ada agar tidak disangka video asli */
  const handle = o.handle.trim().replace(/^@+/, '');
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,.8)';
  ctx.shadowBlur = 8;
  ctx.font = `400 33px ${FONT}`;
  ctx.fillText(`${handle ? `@${handle} · ` : ''}dibuat di Relic`, 1048, THUMB.y + THUMB.h + 262);
  ctx.restore();
}
