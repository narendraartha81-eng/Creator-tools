/* alat gambar bersama untuk design QRIS dan testimoni */
export const TALL = 'RelicTall, "Arial Narrow", sans-serif';
export const POSTER = 'RelicPoster, Impact, sans-serif';
export const HEAVY = 'RelicHeavy, Montserrat, sans-serif';
export const BUBBLE = 'RelicBubble, "Comic Sans MS", cursive';
export const SCRIPT = 'RelicScript, cursive';

export const up = (s) => (s || '').toUpperCase();

export function gradient(ctx, top, bottom, colors) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}

/* Tulisan diatur dari tinggi huruf besarnya, lalu dirapatkan supaya muat di lebar kotak */
export function words(ctx, text, { font, weight = 400, x, top, cap, width, align = 'center', squeeze = 1, fill, stroke, line = 0, shadow, spacing = 0 }) {
  if (!text) return;
  ctx.save();
  ctx.font = `${weight} 200px ${font}`;
  const ratio = (ctx.measureText('H').actualBoundingBoxAscent || 145) / 200;
  const size = cap / ratio;
  ctx.font = `${weight} ${size}px ${font}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  const natural = ctx.measureText(text).width || 1;
  const sx = Math.min(squeeze, width / natural);
  ctx.translate(align === 'center' ? x - (natural * sx) / 2 : x, top + cap);
  ctx.scale(sx, 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = cap * 0.09;
    ctx.shadowOffsetY = cap * 0.04;
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.strokeText(text, 0, 0);
    ctx.shadowColor = 'transparent';
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/* tulisan gelembung: garis luar gelap, garis putih, isi dua warna, huruf sedikit naik turun */
export function bubble(ctx, text, { x, y, cap, width, fill, outer, inner = '#fff', angle = 0, font = BUBBLE, weight = 700, wobble = 1, thick = 1 }) {
  if (!text) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.font = `${weight} 200px ${font}`;
  const size = cap / ((ctx.measureText('H').actualBoundingBoxAscent || 145) / 200);
  ctx.font = `${weight} ${size}px ${font}`;
  const joined = font === SCRIPT; /* huruf sambung digambar utuh */
  const parts = joined ? [text] : [...text];
  const widths = parts.map((p) => ctx.measureText(p).width);
  const total = widths.reduce((a, b) => a + b, 0);
  const sx = Math.min(1.1, width / total);
  ctx.scale(sx, 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  const paint = (draw) => {
    let left = -total / 2;
    parts.forEach((p, i) => {
      const lift = joined ? 0 : [0, -0.07, 0.04, -0.03, 0.06, -0.04][i % 6] * cap * wobble;
      draw(p, left, cap / 2 + lift);
      left += widths[i];
    });
  };
  ctx.shadowColor = 'rgba(0,0,0,.22)';
  ctx.shadowOffsetY = cap * 0.07;
  ctx.strokeStyle = outer;
  ctx.lineWidth = cap * 0.44 * thick;
  paint((p, a, b) => ctx.strokeText(p, a, b));
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = inner;
  ctx.lineWidth = cap * 0.27 * thick;
  paint((p, a, b) => ctx.strokeText(p, a, b));
  const g = ctx.createLinearGradient(0, -cap / 2, 0, cap / 2);
  g.addColorStop(0, fill[0]);
  g.addColorStop(0.52, fill[0]);
  g.addColorStop(0.53, fill[1]);
  g.addColorStop(1, fill[1]);
  ctx.fillStyle = g;
  paint((p, a, b) => ctx.fillText(p, a, b));
  ctx.restore();
}

export function box(ctx, x, y, w, h, r, fill, stroke, line = 0) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/* gambar bagian foto yang dipilih, dipaskan di tengah titik (cx, cy) */
export function drawCrop(ctx, { src, crop }, cx, cy, w, h, choose = Math.min) {
  const sw = src.width * crop.w;
  const sh = src.height * crop.h;
  const fit = choose(w / sw, h / sh);
  ctx.drawImage(src, src.width * crop.x, src.height * crop.y, sw, sh, cx - (sw * fit) / 2, cy - (sh * fit) / 2, sw * fit, sh * fit);
}

/* kotak putih berisi QRIS, boleh miring */
export function qrCard(ctx, photo, [cx, cy, side, angle = 0]) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angle * Math.PI) / 180);
  box(ctx, -side / 2, -side / 2, side, side, side * 0.06, '#fff');
  ctx.clip();
  if (photo) {
    drawCrop(ctx, photo, 0, 0, side * 0.9, side * 0.9); /* sisakan tepi putih supaya tetap terbaca */
  } else {
    ctx.fillStyle = '#e4e6ea';
    ctx.fillRect(-side / 2, -side / 2, side, side);
    ctx.fillStyle = '#8a8f99';
    ctx.font = `800 ${side / 10}px ${HEAVY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FOTO QRIS', 0, 0);
  }
  ctx.restore();
}

export const loadFonts = () =>
  Promise.all([`700 100px ${TALL}`, `400 100px ${POSTER}`, `800 100px ${HEAVY}`, `700 100px ${BUBBLE}`, `400 100px ${SCRIPT}`].map((f) => document.fonts.load(f).catch(() => {})));
