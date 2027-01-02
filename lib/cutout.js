/* Memotong karakter dari coretan (cara GrabCut: model warna + potong graf).
   Semua dihitung di HP, foto tidak dikirim ke mana pun.
   seeds: 1 = ambil, 2 = buang, 3 = di dalam lingkaran, 0 = belum dicoret. */

const K = 5;

/* jarak (perkiraan) tiap piksel ke coretan "ambil" */
function distance(seeds, w, h) {
  const d = new Float32Array(w * h).fill(1e9);
  for (let i = 0; i < d.length; i += 1) if (seeds[i] === 1) d[i] = 0;
  const relax = (i, j, c) => {
    if (d[j] + c < d[i]) d[i] = d[j] + c;
  };
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (x) relax(i, i - 1, 1);
      if (y) {
        relax(i, i - w, 1);
        if (x) relax(i, i - w - 1, 1.41);
        if (x < w - 1) relax(i, i - w + 1, 1.41);
      }
    }
  for (let y = h - 1; y >= 0; y -= 1)
    for (let x = w - 1; x >= 0; x -= 1) {
      const i = y * w + x;
      if (x < w - 1) relax(i, i + 1, 1);
      if (y < h - 1) {
        relax(i, i + w, 1);
        if (x < w - 1) relax(i, i + w + 1, 1.41);
        if (x) relax(i, i + w - 1, 1.41);
      }
    }
  return d;
}

/* campuran K gaussian untuk satu kelas warna */
function fit(px, list, prev) {
  const n = list.length;
  if (!n) return prev;
  const label = new Uint8Array(n);
  let means = prev?.map((g) => g.mean);
  if (!means) {
    /* awal: k-means, titik awal disebar menurut terang gelap */
    const lum = (i) => px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
    const step = Math.max(1, Math.floor(n / 400));
    const sample = [];
    for (let i = 0; i < n; i += step) sample.push(list[i]);
    sample.sort((a, b) => lum(a) - lum(b));
    means = Array.from({ length: K }, (_, k) => {
      const i = sample[Math.floor(((k + 0.5) / K) * sample.length)];
      return [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
    });
  }
  let stats;
  for (let round = 0; round < (prev ? 1 : 6); round += 1) {
    stats = means.map(() => new Float64Array(10));
    for (let t = 0; t < n; t += 1) {
      const p = list[t] * 4;
      const r = px[p];
      const g = px[p + 1];
      const b = px[p + 2];
      let best = 0;
      let low = Infinity;
      for (let k = 0; k < means.length; k += 1) {
        let score;
        if (prev) score = cost1(prev[k], r, g, b);
        else score = (r - means[k][0]) ** 2 + (g - means[k][1]) ** 2 + (b - means[k][2]) ** 2;
        if (score < low) {
          low = score;
          best = k;
        }
      }
      label[t] = best;
      const s = stats[best];
      s[0] += 1;
      s[1] += r;
      s[2] += g;
      s[3] += b;
      s[4] += r * r;
      s[5] += r * g;
      s[6] += r * b;
      s[7] += g * g;
      s[8] += g * b;
      s[9] += b * b;
    }
    means = stats.map((s, k) => (s[0] ? [s[1] / s[0], s[2] / s[0], s[3] / s[0]] : means[k]));
  }
  return stats.map((s, k) => {
    const c = s[0] || 1;
    const [mr, mg, mb] = means[k];
    const a = s[4] / c - mr * mr + 12;
    const b = s[5] / c - mr * mg;
    const d = s[6] / c - mr * mb;
    const e = s[7] / c - mg * mg + 12;
    const f = s[8] / c - mg * mb;
    const g = s[9] / c - mb * mb + 12;
    const det = Math.max(1, a * (e * g - f * f) - b * (b * g - f * d) + d * (b * f - e * d));
    return {
      mean: means[k],
      inv: [(e * g - f * f) / det, (d * f - b * g) / det, (b * f - d * e) / det, (a * g - d * d) / det, (b * d - a * f) / det, (a * e - b * b) / det],
      weight: s[0] / n,
      norm: -Math.log(Math.max(1e-6, s[0] / n)) + 0.5 * Math.log(det),
    };
  });
}

function cost1(c, r, g, b) {
  const x = r - c.mean[0];
  const y = g - c.mean[1];
  const z = b - c.mean[2];
  const v = c.inv;
  return c.norm + 0.5 * (v[0] * x * x + v[3] * y * y + v[5] * z * z + 2 * (v[1] * x * y + v[2] * x * z + v[4] * y * z));
}

function cost(model, r, g, b) {
  let low = Infinity;
  for (let k = 0; k < model.length; k += 1) {
    if (!model[k].weight) continue;
    const v = cost1(model[k], r, g, b);
    if (v < low) low = v;
  }
  return low;
}

/* potong graf (Boykov-Kolmogorov) di atas grid 8 tetangga.
   cap: sisa kapasitas tiap sisi, term: > 0 ke sumber, < 0 ke tujuan. */
const DX = [1, -1, 0, 0, 1, -1, -1, 1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];

function maxflow(w, h, cap, term) {
  const n = w * h;
  const NONE = -1;
  const ROOT = 8;
  const offset = DX.map((dx, d) => DY[d] * w + dx);
  const tree = new Uint8Array(n);
  const parent = new Int8Array(n).fill(NONE);
  const stamp = new Int32Array(n);
  const depth = new Int32Array(n);
  const queued = new Uint8Array(n);
  const queue = new Int32Array(n + 1);
  let head = 0;
  let tail = 0;
  let time = 0;
  const orphans = [];
  const push = (i) => {
    if (queued[i]) return;
    queued[i] = 1;
    queue[tail] = i;
    tail = (tail + 1) % (n + 1);
  };
  const inside = (i, d) => {
    const x = (i % w) + DX[d];
    const y = ((i / w) | 0) + DY[d];
    return x >= 0 && x < w && y >= 0 && y < h;
  };
  for (let i = 0; i < n; i += 1) {
    if (!term[i]) continue;
    tree[i] = term[i] > 0 ? 1 : 2;
    parent[i] = ROOT;
    depth[i] = 1;
    push(i);
  }

  /* sisi s->t lewat a (pohon sumber) dan b (pohon tujuan) dengan arah d dari a */
  const augment = (a, d, b) => {
    let flow = cap[a * 8 + d];
    let i = a;
    while (parent[i] !== ROOT) {
      const p = i + offset[parent[i]];
      flow = Math.min(flow, cap[p * 8 + (parent[i] ^ 1)]);
      i = p;
    }
    flow = Math.min(flow, term[i]);
    let j = b;
    while (parent[j] !== ROOT) {
      flow = Math.min(flow, cap[j * 8 + parent[j]]);
      j += offset[parent[j]];
    }
    flow = Math.min(flow, -term[j]);

    cap[a * 8 + d] -= flow;
    cap[b * 8 + (d ^ 1)] += flow;
    i = a;
    while (parent[i] !== ROOT) {
      const up = parent[i];
      const p = i + offset[up];
      cap[p * 8 + (up ^ 1)] -= flow;
      cap[i * 8 + up] += flow;
      if (cap[p * 8 + (up ^ 1)] <= 1e-4) {
        parent[i] = NONE;
        orphans.push(i);
      }
      i = p;
    }
    term[i] -= flow;
    if (term[i] <= 1e-4) {
      term[i] = 0;
      parent[i] = NONE;
      orphans.push(i);
    }
    j = b;
    while (parent[j] !== ROOT) {
      const up = parent[j];
      const p = j + offset[up];
      cap[j * 8 + up] -= flow;
      cap[p * 8 + (up ^ 1)] += flow;
      if (cap[j * 8 + up] <= 1e-4) {
        parent[j] = NONE;
        orphans.push(j);
      }
      j = p;
    }
    term[j] += flow;
    if (term[j] >= -1e-4) {
      term[j] = 0;
      parent[j] = NONE;
      orphans.push(j);
    }
  };

  /* jarak ke akar, atau 0 kalau jalurnya putus */
  const rooted = (start) => {
    let i = start;
    let steps = 0;
    for (;;) {
      if (stamp[i] === time) {
        steps += depth[i];
        break;
      }
      if (parent[i] === NONE) return 0;
      steps += 1;
      if (parent[i] === ROOT) {
        stamp[i] = time;
        depth[i] = 1;
        break;
      }
      i += offset[parent[i]];
    }
    let j = start;
    let left = steps;
    while (stamp[j] !== time) {
      stamp[j] = time;
      depth[j] = left;
      left -= 1;
      j += offset[parent[j]];
    }
    return steps;
  };

  const adopt = () => {
    while (orphans.length) {
      const i = orphans.pop();
      const side = tree[i];
      let best = NONE;
      let low = Infinity;
      for (let d = 0; d < 8; d += 1) {
        if (!inside(i, d)) continue;
        const q = i + offset[d];
        if (tree[q] !== side || parent[q] === NONE) continue;
        const open = side === 1 ? cap[q * 8 + (d ^ 1)] : cap[i * 8 + d];
        if (open <= 1e-4) continue;
        const len = rooted(q);
        if (len && len < low) {
          low = len;
          best = d;
        }
      }
      if (best !== NONE) {
        parent[i] = best;
        stamp[i] = time;
        depth[i] = low + 1;
        continue;
      }
      for (let d = 0; d < 8; d += 1) {
        if (!inside(i, d)) continue;
        const q = i + offset[d];
        if (tree[q] !== side) continue;
        const open = side === 1 ? cap[q * 8 + (d ^ 1)] : cap[i * 8 + d];
        if (open > 1e-4) push(q);
        if (parent[q] !== NONE && parent[q] !== ROOT && q + offset[parent[q]] === i) {
          parent[q] = NONE;
          orphans.push(q);
        }
      }
      tree[i] = 0;
    }
  };

  while (head !== tail) {
    const p = queue[head];
    let found = false;
    if (tree[p] && parent[p] !== NONE) {
      for (let d = 0; d < 8; d += 1) {
        if (!inside(p, d)) continue;
        const q = p + offset[d];
        const open = tree[p] === 1 ? cap[p * 8 + d] : cap[q * 8 + (d ^ 1)];
        if (open <= 1e-4) continue;
        if (!tree[q]) {
          tree[q] = tree[p];
          parent[q] = d ^ 1;
          stamp[q] = stamp[p];
          depth[q] = depth[p] + 1;
          push(q);
        } else if (tree[q] !== tree[p]) {
          time += 1;
          if (tree[p] === 1) augment(p, d, q);
          else augment(q, d ^ 1, p);
          adopt();
          found = true;
          break;
        }
      }
    }
    if (!found) {
      head = (head + 1) % (n + 1);
      queued[p] = 0;
    }
  }
  return tree;
}

/* buang pulau kecil yang tidak kena coretan, tambal lubang kecil */
function tidy(mask, seeds, w, h) {
  const n = w * h;
  const marked = seeds.includes(1);
  const islands = [];
  const seen = new Uint8Array(n);
  const stack = new Int32Array(n);
  for (let start = 0; start < n; start += 1) {
    if (seen[start]) continue;
    const value = mask[start];
    const group = [start];
    let top = 0;
    let touches = false;
    let seeded = false;
    stack[top++] = start;
    seen[start] = 1;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i / w) | 0;
      if (!x || !y || x === w - 1 || y === h - 1) touches = true;
      if (seeds[i] === (value ? 1 : 2)) seeded = true;
      const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      for (const j of next) {
        if (j >= 0 && !seen[j] && mask[j] === value) {
          seen[j] = 1;
          stack[top++] = j;
          group.push(j);
        }
      }
    }
    if (value && !seeded) {
      if (marked) for (const i of group) mask[i] = 0;
      else islands.push(group);
    }
    if (!value && !seeded && !touches && group.length < n * 0.012) for (const i of group) mask[i] = 1;
  }
  const largest = islands.reduce((m, g) => Math.max(m, g.length), 0);
  for (const group of islands) if (group.length < largest * 0.06) for (const i of group) mask[i] = 0;
  return mask;
}

export function segment(px, w, h, seeds) {
  const n = w * h;
  const size = Math.max(w, h);
  const loop = seeds.includes(3);
  const dist = loop ? null : distance(seeds, w, h);
  const near = size * 0.14;
  const border = (i) => {
    const x = i % w;
    const y = (i / w) | 0;
    return x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
  };
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) mask[i] = seeds[i] === 1 || (seeds[i] !== 2 && (loop ? seeds[i] === 3 : dist[i] < near && !border(i))) ? 1 : 0;

  /* kekuatan sambungan antar tetangga: lemah di tepi warna yang tajam */
  let total = 0;
  let count = 0;
  const diff = (i, j) => (px[i * 4] - px[j * 4]) ** 2 + (px[i * 4 + 1] - px[j * 4 + 1]) ** 2 + (px[i * 4 + 2] - px[j * 4 + 2]) ** 2;
  for (let y = 0; y < h - 1; y += 1)
    for (let x = 0; x < w - 1; x += 1) {
      const i = y * w + x;
      total += diff(i, i + 1) + diff(i, i + w);
      count += 2;
    }
  const beta = 1 / (2 * (total / Math.max(1, count)) + 1e-3);
  const links = new Float32Array(n * 8);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      for (const d of [0, 2, 4, 6]) {
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const j = ny * w + nx;
        const v = ((d < 4 ? 1 : 0.707) * 22 * (0.06 + Math.exp(-beta * diff(i, j)))) / 1.06;
        links[i * 8 + d] = v;
        links[j * 8 + (d ^ 1)] = v;
      }
    }

  let fg = null;
  let bg = null;
  const cap = new Float32Array(n * 8);
  const term = new Float32Array(n);
  for (let round = 0; round < 3; round += 1) {
    const a = [];
    const b = [];
    for (let i = 0; i < n; i += 1) (mask[i] ? a : b).push(i);
    fg = fit(px, a, fg);
    bg = fit(px, b, bg);
    if (!fg || !bg) break;
    for (let i = 0; i < n; i += 1) {
      if (seeds[i] === 1) term[i] = 1e6;
      else if (seeds[i] === 2) term[i] = -1e6;
      else {
        const r = px[i * 4];
        const g = px[i * 4 + 1];
        const bl = px[i * 4 + 2];
        /* makin jauh dari coretan, makin dianggap latar */
        const far = loop ? -1.2 : Math.max(0, dist[i] / near - 0.55) * 2.2 - Math.max(0, 1 - dist[i] / (near * 0.35)) * 1.2;
        term[i] = cost(bg, r, g, bl) - cost(fg, r, g, bl) - far;
        if (!loop && border(i)) term[i] -= 4;
      }
    }
    cap.set(links);
    const tree = maxflow(w, h, cap, term);
    for (let i = 0; i < n; i += 1) mask[i] = tree[i] === 1 ? 1 : 0;
  }
  return tidy(mask, seeds, w, h);
}

/* rata-rata kotak, untuk merapikan tepi */
function boxMean(src, w, h, r) {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    let sum = 0;
    const row = y * w;
    for (let x = -r; x <= r; x += 1) sum += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x += 1) {
      tmp[row + x] = sum / (2 * r + 1);
      sum += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x += 1) {
    let sum = 0;
    for (let y = -r; y <= r; y += 1) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y += 1) {
      out[y * w + x] = sum / (2 * r + 1);
      sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

/* tepi topeng kecil ditempelkan ke tepi asli foto besar (guided filter).
   Mengisi kanal alpha pada px. */
export function refine(px, w, h, coarse) {
  const n = w * h;
  const I = new Float32Array(n);
  for (let i = 0; i < n; i += 1) I[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
  const r = Math.max(2, Math.round(Math.max(w, h) / 160));
  const mul = (a, b) => {
    const o = new Float32Array(n);
    for (let i = 0; i < n; i += 1) o[i] = a[i] * b[i];
    return o;
  };
  const mI = boxMean(I, w, h, r);
  const mP = boxMean(coarse, w, h, r);
  const mIP = boxMean(mul(I, coarse), w, h, r);
  const mII = boxMean(mul(I, I), w, h, r);
  const a = new Float32Array(n);
  const b = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    a[i] = (mIP[i] - mI[i] * mP[i]) / (mII[i] - mI[i] * mI[i] + 0.002);
    b[i] = mP[i] - a[i] * mI[i];
  }
  const ma = boxMean(a, w, h, r);
  const mb = boxMean(b, w, h, r);
  for (let i = 0; i < n; i += 1) {
    const q = Math.min(1, Math.max(0, (ma[i] * I[i] + mb[i] - 0.28) / 0.44));
    px[i * 4 + 3] = Math.round(q * q * (3 - 2 * q) * px[i * 4 + 3]);
  }
}
