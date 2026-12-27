/* Penanda simulasi: kecil dan transparan di pojok kanan bawah, bayangan tipis agar tetap terbaca */
export function stamp(ctx, W, H) {
  const u = Math.min(W, H) / 1080;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `500 ${24 * u}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 5 * u;
  ctx.fillStyle = 'rgba(255,255,255,.42)';
  ctx.fillText('simulasi · Relic', W - 24 * u, H - 24 * u);
  ctx.restore();
}
