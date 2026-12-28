/* Hapus tulisan/watermark di dalam kotak pilihan, ditambal dengan tekstur di sekitarnya */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* mengembalikan potongan asli (untuk urungkan), atau null kalau tidak ada tulisan yang ketemu */
export function erase(canvas, box, mode) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const s = Math.max(0.5, Math.min(canvas.width, canvas.height) / 1080);
  const reach = Math.round(130 * s);
  const bx0 = clamp(Math.floor(box.x), 0, canvas.width);
  const by0 = clamp(Math.floor(box.y), 0, canvas.height);
  const bx1 = clamp(Math.ceil(box.x + box.w), 0, canvas.width);
  const by1 = clamp(Math.ceil(box.y + box.h), 0, canvas.height);
  const x0 = Math.max(0, bx0 - reach - 20);
  const y0 = Math.max(0, by0 - reach - 20);
  const w = Math.min(canvas.width, bx1 + reach + 20) - x0;
  const h = Math.min(canvas.height, by1 + reach + 20) - y0;
  const before = ctx.getImageData(x0, y0, w, h);
  const image = ctx.getImageData(x0, y0, w, h);
  const d = image.data;

  /* 1. tandai piksel yang akan dihapus */
  const mask = new Uint8Array(w * h);
  const grow = mode === 'text' ? Math.max(2, Math.round(4 * s)) : 0;
  let found = 0;
  for (let y = by0 - y0; y < by1 - y0; y++)
    for (let x = bx0 - x0; x < bx1 - x0; x++) {
      const i = (y * w + x) * 4;
      const low = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mode === 'text' && (low < 165 || Math.max(d[i], d[i + 1], d[i + 2]) - low > 60)) continue;
      found++;
      for (let dy = -grow; dy <= grow; dy++)
        for (let dx = -grow; dx <= grow; dx++) {
          const a = x + dx;
          const b = y + dy;
          if (a >= 0 && b >= 0 && a < w && b < h && dx * dx + dy * dy <= grow * grow + 1) mask[b * w + a] = 1;
        }
    }
  if (found < 20) return null;

  /* 2. bagi jadi petak kecil, kerjakan dari tepi ke tengah */
  const tile = Math.max(10, Math.round(24 * s));
  const tiles = [];
  for (let ty = by0 - y0 - grow; ty < by1 - y0 + grow; ty += tile)
    for (let tx = bx0 - x0 - grow; tx < bx1 - x0 + grow; tx += tile) {
      const depth = Math.min(tx - (bx0 - x0), ty - (by0 - y0), bx1 - x0 - tx - tile, by1 - y0 - ty - tile);
      tiles.push({ tx, ty, depth });
    }
  tiles.sort((a, b) => a.depth - b.depth);

  const sum = new Int32Array((w + 1) * (h + 1));
  const count = () => {
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        row += mask[y * w + x];
        sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
      }
    }
  };
  count();

  const ringSize = Math.max(3, Math.round(7 * s));
  const stride = Math.max(2, Math.round(reach / 40));
  for (const { tx, ty } of tiles) {
    const part = [];
    let left = w, top = h, right = 0, bottom = 0;
    for (let y = Math.max(0, ty); y < Math.min(h, ty + tile); y++)
      for (let x = Math.max(0, tx); x < Math.min(w, tx + tile); x++)
        if (mask[y * w + x]) {
          part.push(y * w + x);
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
    if (!part.length) continue;
    left = Math.max(0, left - ringSize);
    top = Math.max(0, top - ringSize);
    right = Math.min(w - 1, right + ringSize);
    bottom = Math.min(h - 1, bottom + ringSize);
    const around = [];
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) if (!mask[y * w + x]) around.push(y * w + x);
    const skip = Math.max(1, Math.floor(around.length / 260));
    const ring = around.filter((_, i) => i % skip === 0);

    /* 3. cari potongan terdekat yang tepinya paling mirip */
    let best = null;
    const test = (dx, dy) => {
      if (left + dx < 0 || top + dy < 0 || right + dx >= w || bottom + dy >= h) return;
      const a = (top + dy) * (w + 1);
      const b = (bottom + dy + 1) * (w + 1);
      if (sum[b + right + dx + 1] - sum[b + left + dx] - sum[a + right + dx + 1] + sum[a + left + dx]) return;
      const off = (dy * w + dx) * 4;
      let score = (Math.abs(dx) + Math.abs(dy)) * 0.06;
      for (let c = 0; c < 3; c++) {
        let m = 0, q = 0;
        for (const p of ring) {
          const v = d[p * 4 + c] - d[p * 4 + c + off];
          m += v;
          q += v * v;
        }
        m /= ring.length || 1;
        score += q / (ring.length || 1) - m * m * 0.85;
      }
      if (!best || score < best.score) best = { dx, dy, score };
    };
    for (let dy = -reach; dy <= reach; dy += stride) for (let dx = -reach; dx <= reach; dx += stride) test(dx, dy);
    if (best) {
      const { dx, dy } = best;
      for (let j = -stride + 1; j < stride; j++) for (let i = -stride + 1; i < stride; i++) test(dx + i, dy + j);
    }

    /* 4. salin, lalu ratakan beda warna dari tepi ke dalam */
    const bw = right - left + 1;
    const bh = bottom - top + 1;
    const off = best ? best.dy * w + best.dx : 0;
    for (let c = 0; c < 3; c++) {
      const field = new Float32Array(bw * bh);
      const state = new Uint8Array(bw * bh); /* 1 tepi, 2 diisi */
      let mean = 0;
      for (const p of around) {
        const k = (((p / w) | 0) - top) * bw + (p % w) - left;
        field[k] = d[p * 4 + c] - (best ? d[(p + off) * 4 + c] : 0);
        state[k] = 1;
        mean += field[k];
      }
      mean /= around.length || 1;
      const inner = part.map((p) => (((p / w) | 0) - top) * bw + (p % w) - left);
      for (const k of inner) {
        field[k] = mean;
        state[k] = 2;
      }
      for (let n = 0; n < 60; n++)
        for (const k of inner) {
          let total = 0, used = 0;
          if (k % bw > 0 && state[k - 1]) (total += field[k - 1]), used++;
          if (k % bw < bw - 1 && state[k + 1]) (total += field[k + 1]), used++;
          if (k >= bw && state[k - bw]) (total += field[k - bw]), used++;
          if (k < bw * (bh - 1) && state[k + bw]) (total += field[k + bw]), used++;
          if (used) field[k] = total / used;
        }
      part.forEach((p, i) => {
        d[p * 4 + c] = field[inner[i]] + (best ? d[(p + off) * 4 + c] : 0);
      });
    }
    for (const p of part) mask[p] = 0;
    count();
  }
  ctx.putImageData(image, x0, y0);
  return { x: x0, y: y0, data: before };
}
