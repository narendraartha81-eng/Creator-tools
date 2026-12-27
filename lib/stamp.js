/* Penanda simulasi: kecil, agak transparan, di pojok kanan bawah hasil gambar */
export function stamp(ctx, W, H) {
  const u = Math.min(W, H) / 1080;
  const text = 'simulasi · Relic';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `500 ${24 * u}px Inter, system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 28 * u;
  const h = 40 * u;
  const x = W - w - 18 * u;
  const y = H - h - 18 * u;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,.34)';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.74)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + u);
  ctx.restore();
}
