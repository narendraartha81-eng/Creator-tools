/* Perbesar bertahap lalu tajamkan (unsharp mask). Bukan AI: tidak menambah detail baru. */
export const TARGETS = { hd: 1920, '4k': 3840 };

export function targetSize(image, target) {
  const scale = TARGETS[target] / Math.max(image.width, image.height);
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
}

function draw(source, width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return c;
}

function sharpen(canvas, amount, radius) {
  if (amount <= 0) return;
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d');
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  const horizontal = new Uint8ClampedArray(data.length);
  const blurred = new Uint8ClampedArray(data.length);
  const pass = (src, dst, count, length, step, lineStep) => {
    for (let l = 0; l < count; l++) {
      for (let c = 0; c < 3; c++) {
        const base = l * lineStep + c;
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += src[base + Math.max(0, Math.min(length - 1, k)) * step];
        for (let p = 0; p < length; p++) {
          dst[base + p * step] = sum / (2 * radius + 1);
          sum += src[base + Math.min(length - 1, p + radius + 1) * step] - src[base + Math.max(0, p - radius) * step];
        }
      }
    }
  };
  pass(data, horizontal, h, w, 4, w * 4);
  pass(horizontal, blurred, w, h, w * 4, 4);
  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const diff = data[i + c] - blurred[i + c];
      // Ambang kecil agar noise halus tidak ikut ditajamkan
      if (diff > 2 || diff < -2) data[i + c] = data[i + c] + diff * amount;
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function enhance(image, target, strength) {
  const { width, height } = targetSize(image, target);
  let source = image;
  let w = image.width;
  while (w * 2 < width) {
    w *= 2;
    source = draw(source, w, Math.round((w * image.height) / image.width));
  }
  const out = draw(source, width, height);
  const scale = width / image.width;
  sharpen(out, strength / 100, Math.max(1, Math.min(3, Math.round(scale))));
  return out;
}
