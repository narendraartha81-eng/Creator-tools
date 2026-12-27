/* Kartu pertanyaan ala story, ditaruh di atas foto dari galeri */
const FONT = 'Inter, -apple-system, "Helvetica Neue", system-ui, sans-serif';

export function outputSize(photo) {
  if (!photo) return { W: 1080, H: 1920 };
  const W = Math.round(Math.min(Math.max(photo.width, 1080), 1440));
  const ratio = Math.min(Math.max(photo.height / photo.width, 0.5), 2.4);
  return { W, H: Math.round(W * ratio) };
}

function wrap(ctx, text, max) {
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
  return lines.slice(0, 8);
}

/* Menggambar semuanya, lalu mengembalikan posisi kotak (piksel kanvas) */
export function renderQuestion(canvas, { photo, title, text, x, y, size }) {
  const { W, H } = outputSize(photo);
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');

  if (photo) {
    const s = Math.max(W / photo.width, H / photo.height);
    ctx.drawImage(photo, (W - photo.width * s) / 2, (H - photo.height * s) / 2, photo.width * s, photo.height * s);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6b7280');
    g.addColorStop(1, '#1f2937');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.textAlign = 'center';
    ctx.font = `500 40px ${FONT}`;
    ctx.fillText('Pilih foto dari galeri', W / 2, H * 0.68);
  }

  /* ukuran kartu mengikuti sisi terpendek supaya pas di foto mendatar */
  const u = (Math.min(W, H) / 1080) * (size / 100);
  const w = 840 * u;
  const head = 134 * u;
  const lineHeight = 66 * u;
  ctx.font = `700 ${52 * u}px ${FONT}`;
  const lines = wrap(ctx, text.trim(), w - 100 * u);
  const body = Math.max(316 * u, lines.length * lineHeight + 130 * u);
  const h = head + body;
  const left = w >= W ? (W - w) / 2 : Math.min(Math.max(x * W - w / 2, 0), W - w);
  const top = h >= H ? (H - h) / 2 : Math.min(Math.max(y * H - h / 2, 0), H - h);
  const radius = 36 * u;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, radius);
  ctx.shadowColor = 'rgba(0,0,0,.28)';
  ctx.shadowBlur = 36 * u;
  ctx.shadowOffsetY = 10 * u;
  ctx.fillStyle = '#eee';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.fillStyle = '#3a3a3b';
  ctx.fillRect(left, top, w, head);
  const g = ctx.createLinearGradient(0, top + head, 0, top + h);
  g.addColorStop(0, '#d2d2d2');
  g.addColorStop(0.55, '#f6f6f6');
  g.addColorStop(1, '#dedede');
  ctx.fillStyle = g;
  ctx.fillRect(left, top + head, w, body);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ececec';
  ctx.font = `500 ${34 * u}px ${FONT}`;
  ctx.fillText(title, left + w / 2, top + head / 2, w - 60 * u);
  ctx.fillStyle = '#111';
  ctx.font = `700 ${52 * u}px ${FONT}`;
  const first = top + head + body / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((l, i) => ctx.fillText(l, left + w / 2, first + i * lineHeight));
  ctx.textBaseline = 'alphabetic';

  return { x: left, y: top, w, h, W, H };
}
