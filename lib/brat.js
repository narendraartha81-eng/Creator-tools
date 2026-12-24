export const BRAT_THEMES = {
  white: ['#FFFFFF', '#000000'],
  classic: ['#8ACE00', '#000000'],
  invert: ['#000000', '#8ACE00'],
};
const FONT = "'Arial Narrow','Roboto Condensed',Arial,sans-serif";
const SIZE = 1000;

function wrap(ctx, paragraphs, size, maxWidth) {
  ctx.font = `400 ${size}px ${FONT}`;
  const space = ctx.measureText(' ').width;
  const lines = [];
  for (const words of paragraphs) {
    let line = [];
    let width = 0;
    for (const word of words) {
      const w = ctx.measureText(word).width;
      if (w > maxWidth) return null;
      if (line.length && width + space + w > maxWidth) {
        lines.push(line);
        line = [];
        width = 0;
      }
      width += (line.length ? space : 0) + w;
      line.push({ word, w });
    }
    lines.push(line);
  }
  return lines;
}

/* Cadangan untuk browser tanpa ctx.filter (Safari/iOS): 3x box blur pada alpha */
function softBlur(ctx, sigma, color) {
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  const a = new Float32Array(SIZE * SIZE);
  const b = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  const radius = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
  const pass = (src, dst, step, lineStep) => {
    for (let l = 0; l < SIZE; l++) {
      const base = l * lineStep;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += src[base + Math.max(0, k) * step];
      for (let p = 0; p < SIZE; p++) {
        dst[base + p * step] = sum / (2 * radius + 1);
        sum += src[base + Math.min(SIZE - 1, p + radius + 1) * step] - src[base + Math.max(0, p - radius) * step];
      }
    }
  };
  for (let i = 0; i < 3; i++) {
    pass(a, b, 1, SIZE);
    pass(b, a, SIZE, 1);
  }
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < a.length; i++) {
    d[i * 4] = rgb[0];
    d[i * 4 + 1] = rgb[1];
    d[i * 4 + 2] = rgb[2];
    d[i * 4 + 3] = a[i];
  }
  ctx.putImageData(img, 0, 0);
}

export function renderBrat(canvas, { text, theme, lower, layout, blur }) {
  const ctx = canvas.getContext('2d');
  const [bg, fg] = BRAT_THEMES[theme];
  const margin = 50;
  const box = SIZE - margin * 2;
  const lineHeight = 1.04;
  const source = lower ? text.toLowerCase() : text;
  const paragraphs = source.split('\n').map((p) => p.trim().split(/\s+/).filter(Boolean)).filter((p) => p.length);

  const layer = document.createElement('canvas');
  layer.width = layer.height = SIZE;
  const t = layer.getContext('2d', { willReadFrequently: true });

  if (paragraphs.length) {
    // Ukuran font terbesar yang masih muat (binary search)
    let lo = 4;
    let hi = layout === 'top' ? 190 : 760;
    let lines = null;
    let size = 4;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const result = wrap(t, paragraphs, mid, box);
      if (result && result.length * mid * lineHeight <= box) {
        lines = result;
        size = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    lines ??= wrap(t, paragraphs, size, box) ?? [];
    t.font = `400 ${size}px ${FONT}`;
    t.fillStyle = fg;
    t.textBaseline = 'middle';
    const top = layout === 'top' ? margin : margin + (box - lines.length * size * lineHeight) / 2;
    lines.forEach((line, i) => {
      const y = top + size * lineHeight * (i + 0.5);
      const words = line.reduce((sum, w) => sum + w.w, 0);
      // Full justify; satu kata saja = rata kiri
      const gap = line.length > 1 ? (box - words) / (line.length - 1) : 0;
      let x = margin;
      for (const w of line) {
        t.fillText(w.word, x, y);
        x += w.w + gap;
      }
    });
  }

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  if (blur > 0 && 'filter' in ctx) {
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(layer, 0, 0);
    ctx.filter = 'none';
  } else {
    if (blur > 0) softBlur(t, blur, fg);
    ctx.drawImage(layer, 0, 0);
  }
}
