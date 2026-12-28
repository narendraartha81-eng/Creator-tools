/* Kartu teks grunge 1080×1920 */
export const W = 1080;
export const H = 1920;
const UI = 'Roboto, Inter, system-ui, sans-serif';
const HEAVY = `RelicGrunge, ${UI}`;

function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function fresh(canvas) {
  canvas.width = W;
  canvas.height = H;
  return canvas.getContext('2d');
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
