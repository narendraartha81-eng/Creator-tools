/* Logo CC FF. Gambar dasar di public/logo sudah tanpa tulisan; tulisannya digambar di sini. */

export const LOGOS = [
  { id: 'coret', name: 'Coretan', w: 736, h: 736, text: 'CHAOS' },
  { id: 'santos', name: 'Graffiti', w: 736, h: 736, text: 'SANTOS', sub: 'esport', image: 'santos' },
  { id: 'sevensix', name: 'Merah miring', w: 736, h: 736, text: 'SEVENSIX', sub: 'ALL AREA', image: 'sevensix' },
  { id: 'atenka', name: 'Emas tumpuk', w: 720, h: 720, text: 'ATENKA' },
  { id: 'mofael', name: 'Chrome biru', w: 736, h: 720, text: 'MOFAEL', image: 'mofael' },
  { id: 'santai', name: 'Neon kuas', w: 736, h: 414, text: 'EYY SANTAI', image: 'santai' },
];

const FONTS = [
  ['LogoCoret', 'coret'],
  ['LogoMiring', 'miring'],
  ['LogoGotik', 'gotik'],
  ['LogoKuas', 'kuas'],
  ['LogoLogam', 'logam'],
];

let fonts;
export function loadLogoFonts() {
  fonts ||= Promise.all(
    FONTS.map(async ([family, file]) => {
      const face = new FontFace(family, `url(/fonts/relic-logo-${file}.woff)`);
      document.fonts.add(await face.load());
    }),
  ).catch((e) => {
    fonts = null;
    throw e;
  });
  return fonts;
}

/* acak yang hasilnya sama untuk tulisan yang sama */
function random(seed) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gradient(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}

function star(ctx, x, y, r, glow = '#fff') {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = r;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.14 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fill();
  ctx.restore();
}

/* Lukis tulisan di lapisan sendiri supaya teksturnya hanya kena huruf.
   cap = tinggi huruf, width = lebar sasaran, layers dari belakang ke depan. */
function word(ctx, text, { font, x, y, cap, width, max = 1.35, layers, texture }) {
  if (!text) return;
  const base = ctx.getTransform();
  const probe = `200px ${font}`;
  ctx.font = probe;
  const m = ctx.measureText(text);
  const ascent = ctx.measureText('H').actualBoundingBoxAscent || 140;
  const size = (200 * cap) / ascent;
  ctx.font = `${size}px ${font}`;
  const natural = (m.width * size) / 200;
  const sx = Math.min(max, width / natural);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const bottom = cap / 2;
  for (const layer of layers) {
    const [dx, dy] = layer.at || [0, 0];
    for (let i = layer.depth || 0; i >= 0; i -= 1) {
      const py = bottom + dy + i;
      if (layer.stroke) {
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = layer.line;
        ctx.strokeText(text, dx, py);
      }
      if (layer.fill) {
        ctx.fillStyle = Array.isArray(layer.fill) ? gradient(ctx, -cap / 2, cap / 2, layer.fill) : layer.fill;
        ctx.fillText(text, dx, py);
      }
    }
  }
  if (texture) {
    const half = (natural * sx) / 2 + 20;
    const off = document.createElement('canvas');
    off.width = ctx.canvas.width;
    off.height = ctx.canvas.height;
    const o = off.getContext('2d');
    o.setTransform(ctx.getTransform());
    o.font = ctx.font;
    o.textAlign = 'center';
    texture(o, half / sx, cap);
    o.globalCompositeOperation = 'destination-in';
    o.fillStyle = '#000';
    o.fillText(text, 0, bottom);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(off, 0, 0);
  }
  ctx.restore();
  ctx.setTransform(base);
}

function speckle(rand, colors, count, size) {
  return (o, half, cap) => {
    for (let i = 0; i < count; i += 1) {
      o.fillStyle = colors[Math.floor(rand() * colors.length)];
      o.beginPath();
      o.arc((rand() * 2 - 1) * half, (rand() - 0.5) * cap * 1.2, rand() * size, 0, Math.PI * 2);
      o.fill();
    }
  };
}

/* huruf coret: garis-garis di petak 4 x 6 */
const G = {
  A: '06 20 46|13 33',
  B: '06 00 30 41 42 33 03|33 44 45 36 06',
  C: '41 30 10 01 05 16 36 45',
  D: '00 06 26 44 42 20 00',
  E: '40 00 06 46|03 33',
  F: '40 00 06|03 33',
  G: '41 30 10 01 05 16 36 45 43 23',
  H: '00 06|40 46|03 43',
  I: '10 30|20 26|16 36',
  J: '40 45 36 16 05',
  K: '00 06|40 03 46',
  L: '00 06 46',
  M: '06 00 23 40 46',
  N: '06 00 46 40',
  O: '10 30 41 45 36 16 05 01 10',
  P: '06 00 30 41 42 33 03',
  Q: '10 30 41 45 36 16 05 01 10|24 46',
  R: '06 00 30 41 42 33 03|23 46',
  S: '41 30 10 01 02 13 33 44 45 36 16 05',
  T: '00 40|20 26',
  U: '00 05 16 36 45 40',
  V: '00 26 40',
  W: '00 16 23 36 40',
  X: '00 46|40 06',
  Y: '00 23 40|23 26',
  Z: '00 40 06 46',
  0: '10 30 41 45 36 16 05 01 10|05 41',
  1: '11 20 26|16 36',
  2: '01 10 30 41 42 06 46',
  3: '00 40 23 44 45 36 16 05',
  4: '36 30 04 44',
  5: '40 00 03 33 44 45 36 06',
  6: '30 12 04 05 16 36 45 44 33 13 04',
  7: '00 40 16',
  8: '10 30 41 42 33 13 02 01 10|13 04 05 16 36 45 44 33',
  9: '42 33 13 02 01 10 30 41 42 34 16',
};

function scribble(ctx, text) {
  const letters = [...text.toUpperCase()].filter((c) => G[c] || c === ' ').slice(0, 14);
  if (!letters.length) return;
  const rand = random(text);
  const jit = (n) => (rand() - 0.5) * n;
  const count = letters.reduce((n, c) => n + (c === ' ' ? 0.8 : 1), 0);
  const step = Math.min(120, 660 / count);
  const lw = step * 0.7;
  const s = Math.min(1, step / 105); /* nama panjang: garis ikut menipis */
  const lh = Math.max(140, Math.min(230, lw * 2.4));
  const core = [];
  let x = 368 - (count * step) / 2;
  const top = 360 - lh / 2;
  ctx.strokeStyle = '#141414';
  ctx.lineCap = 'round';
  const line = (x0, y0, x1, y1, width, over = 0) => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const ux = ((x1 - x0) / len) * over;
    const uy = ((y1 - y0) / len) * over;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0 - ux * rand(), y0 - uy * rand());
    ctx.quadraticCurveTo((x0 + x1) / 2 + jit(7), (y0 + y1) / 2 + jit(7), x1 + ux * rand(), y1 + uy * rand());
    ctx.stroke();
  };
  for (const c of letters) {
    if (c === ' ') {
      x += step * 0.8;
      continue;
    }
    const tilt = jit(0.12);
    const lift = jit(22);
    for (const part of G[c].split('|')) {
      const pts = part.split(' ').map((p) => {
        const gy = +p[1] / 6;
        return [x + (+p[0] / 4) * lw + (0.5 - gy) * lh * (tilt + 0.1), top + gy * lh + lift];
      });
      core.push(pts);
      for (let i = 1; i < pts.length; i += 1) {
        for (let k = 0; k < 5; k += 1) line(pts[i - 1][0] + jit(9 * s), pts[i - 1][1] + jit(9 * s), pts[i][0] + jit(9 * s), pts[i][1] + jit(9 * s), (3 + rand() * 5) * s, 26 * s);
      }
    }
    x += step;
  }
  /* coretan panjang yang menimpa seluruh tulisan */
  const left = 368 - (count * step) / 2 - 30;
  const span = count * step + 60;
  const many = Math.round(110 + 80 * s * s);
  for (let i = 0; i < many; i += 1) {
    const x0 = left + rand() * span;
    const y0 = top - 20 + rand() * (lh + 40);
    const flat = i % 3 === 0;
    const a = flat ? jit(0.12) : (i % 3 === 1 ? 1 : -1) * (0.55 + rand() * 0.75);
    const len = flat ? span * (0.4 + rand() * 0.6) : 70 + rand() * 190;
    line(x0 - (Math.cos(a) * len) / 2, y0 - (Math.sin(a) * len) / 2, x0 + (Math.cos(a) * len) / 2, y0 + (Math.sin(a) * len) / 2, (0.5 + rand() * 1.6) * s);
  }
  /* tebalkan lagi inti huruf supaya namanya tetap terbaca */
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(5.5, 11 * s);
  for (const pts of core) {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  }
}

const DRAW = {
  coret(ctx, { text }) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 736, 736);
    scribble(ctx, text);
  },

  santos(ctx, { text, sub, image }) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 736, 736);
    ctx.drawImage(image, 0, 0, 736, 736);
    const font = 'LogoCoret';
    const rand = random(text);
    word(ctx, text.toUpperCase(), {
      font,
      x: 372,
      y: 575,
      cap: 108,
      width: 420,
      layers: [
        { stroke: '#0a0a0a', line: 42, fill: '#0a0a0a', depth: 8 },
        { stroke: '#cfcfcf', line: 5, fill: [[0, '#fafafa'], [0.55, '#d8d8d8'], [1, '#9b9b9b']] },
      ],
      texture: speckle(rand, ['rgba(20,20,20,.5)', 'rgba(90,90,90,.4)', 'rgba(255,255,255,.7)'], 420, 4.5),
    });
    word(ctx, sub, {
      font: 'LogoMiring',
      x: 385,
      y: 667,
      cap: 40,
      width: 230,
      layers: [
        { stroke: '#0a0a0a', line: 24, fill: '#0a0a0a' },
        { fill: [[0, '#ee6a72'], [1, '#a8222f']] },
      ],
    });
  },

  sevensix(ctx, { text, sub, image }) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 736, 736);
    ctx.drawImage(image, 0, 0, 736, 736);
    ctx.save();
    ctx.translate(430, 498);
    ctx.rotate(-0.58);
    word(ctx, text.toUpperCase(), {
      font: 'LogoMiring',
      x: 0,
      y: 0,
      cap: 92,
      width: 510,
      layers: [
        { at: [-9, 11], stroke: '#8b8b8b', line: 12, fill: '#8b8b8b', depth: 6 },
        { stroke: '#3b0000', line: 12, fill: '#5e0000', depth: 9 },
        { stroke: '#ff8a8a', line: 3, fill: [[0, '#ff3b3b'], [0.45, '#e30613'], [1, '#9c000b']] },
      ],
    });
    word(ctx, sub.toUpperCase(), {
      font: 'LogoCoret',
      x: 20,
      y: 80,
      cap: 30,
      width: 230,
      layers: [{ stroke: '#2b2b2b', line: 9, fill: '#fff', depth: 3 }],
    });
    ctx.restore();
  },

  atenka(ctx, { text }) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 720, 720);
    const rand = random(text);
    const rows = [
      { y: 228, dark: '#220a45', fill: [[0, '#c68bff'], [0.4, '#7b24d6'], [1, '#2c0966']] },
      { y: 358, dark: '#3d0500', fill: [[0, '#ff8a5c'], [0.4, '#dd1010'], [1, '#6d0303']] },
      { y: 485, dark: '#43032e', fill: [[0, '#ff9ade'], [0.4, '#e3159a'], [1, '#780352']] },
    ];
    rows.forEach(({ y, dark, fill }, row) => {
      for (let i = 0; i < 16; i += 1) {
        ctx.fillStyle = [dark, '#c98a1b', fill[1][1]][i % 3];
        const w = 40 + rand() * 130;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(i % 2 ? 40 + rand() * 60 : 560 + rand() * 30, y - 55 + rand() * 110, w, 1 + rand() * 3);
        ctx.globalAlpha = 1;
      }
      word(ctx, text.toUpperCase(), {
        font: 'LogoLogam',
        x: 360 + (row - 1) * 6,
        y,
        cap: 128,
        width: 570,
        layers: [
          { stroke: dark, line: 30, fill: dark, depth: 16 },
          { stroke: '#a86a0c', line: 20 },
          { stroke: '#ffd766', line: 13 },
          { stroke: '#fff3bd', line: 5 },
          { stroke: dark, line: 2, fill },
        ],
        texture: speckle(rand, ['rgba(255,255,255,.45)', 'rgba(255,255,255,.16)', 'rgba(0,0,0,.18)'], 260, 3.4),
      });
    });
    for (let i = 0; i < 16; i += 1) star(ctx, 90 + rand() * 540, 150 + rand() * 390, 12 + rand() * 24, '#ffc63d');
  },

  mofael(ctx, { text, image }) {
    ctx.drawImage(image, 0, 0, 736, 720);
    const rand = random(text);
    word(ctx, text.toUpperCase(), {
      font: 'LogoGotik',
      x: 368,
      y: 354,
      cap: 118,
      width: 500,
      layers: [
        { stroke: '#04061c', line: 26, fill: '#04061c', depth: 10 },
        { stroke: '#2a36d0', line: 13 },
        { stroke: '#dfe8ff', line: 5, fill: [[0, '#ffffff'], [0.3, '#b9c8ff'], [0.5, '#2430b8'], [0.62, '#101a6e'], [0.76, '#7f9bff'], [1, '#f4f6ff']] },
      ],
      texture: (o, half, cap) => {
        for (let i = 0; i < 46; i += 1) {
          o.strokeStyle = ['rgba(255,255,255,.75)', 'rgba(40,70,255,.6)', 'rgba(190,150,255,.5)'][i % 3];
          o.lineWidth = 1 + rand() * 4;
          const x = (rand() * 2 - 1) * half;
          const y = (rand() - 0.5) * cap;
          o.beginPath();
          o.moveTo(x, y);
          o.quadraticCurveTo(x + 20, y - 8 - rand() * 14, x + 30 + rand() * 50, y - 4);
          o.stroke();
        }
      },
    });
    for (const [x, y, r] of [[208, 312, 20], [505, 300, 26], [300, 405, 16], [575, 372, 18]]) star(ctx, x, y, r, '#6f8bff');
  },

  santai(ctx, { text, image }) {
    ctx.drawImage(image, 0, 0, 736, 414);
    const clean = text.toUpperCase().trim();
    if (!clean) return;
    const cut = clean.indexOf(' ');
    const half = Math.ceil(clean.length / 2);
    const first = cut > 0 ? clean.slice(0, cut) : clean.slice(0, half);
    const rest = cut > 0 ? clean.slice(cut + 1) : clean.slice(half);
    ctx.font = '100px LogoKuas';
    const a = ctx.measureText(first).width;
    const b = ctx.measureText(rest).width;
    const total = Math.min(630, (a + b) * 1.25);
    const wa = (total * a) / (a + b || 1);
    const left = 378 - total / 2;
    const silver = [[0, '#ffffff'], [0.5, '#e9edf5'], [0.62, '#9aa3b8'], [1, '#f7f9ff']];
    const neon = [[0, '#7ef0ff'], [0.35, '#1fb6ff'], [0.62, '#3a4bff'], [0.8, '#a21bf0'], [1, '#ff3df0']];
    const part = (value, fill, x, width) => {
      if (!value) return;
      ctx.save();
      ctx.translate(x, 192);
      ctx.rotate(-0.06);
      ctx.transform(1, 0, -0.2, 1, 0, 0);
      word(ctx, value, {
        font: 'LogoKuas',
        x: 0,
        y: 0,
        cap: 112,
        width,
        layers: [
          { at: [8, 6], stroke: '#7a16d8', line: 22, fill: '#7a16d8' },
          { stroke: '#0a0630', line: 18, fill: '#0a0630', depth: 6 },
          { stroke: '#dfe6ff', line: 3, fill },
        ],
      });
      ctx.restore();
    };
    part(first, silver, left + wa / 2, wa);
    part(rest, neon, left + wa + (total - wa) / 2, total - wa);
    for (const [x, y, r] of [[105, 128, 22], [690, 128, 20], [365, 240, 14], [250, 150, 11]]) star(ctx, x, y, r, '#b06bff');
  },
};

export function drawLogo(canvas, id, values) {
  const logo = LOGOS.find((l) => l.id === id);
  canvas.width = logo.w * 2;
  canvas.height = logo.h * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.imageSmoothingQuality = 'high';
  DRAW[id](ctx, values);
}
