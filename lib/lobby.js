/*
 * Urutan lapisan: 1) gambar lobby dari galeri  2) karakter (opsional)  3) nama, teks, role.
 * Semua posisi disimpan sebagai pecahan 0..1 sehingga cocok untuk gambar berasio apa pun.
 */
export const ROLES = {
  exp: { name: 'EXP LANE', color: '#ff8a5c' },
  jungle: { name: 'JUNGLE', color: '#69e08a' },
  mid: { name: 'MID LANE', color: '#b693ff' },
  gold: { name: 'GOLD LANE', color: '#ffd45c' },
  roam: { name: 'ROAM', color: '#62d4ff' },
};
const FONT = "'Barlow Condensed','Roboto Condensed','Arial Narrow',sans-serif";

export function canvasSize(image) {
  if (!image) return { width: 1920, height: 1080 };
  const long = Math.max(image.width, image.height);
  const scale = Math.min(3840, Math.max(1920, long)) / long;
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* Ikon role digambar sendiri, koordinat -1..1 */
function roleIcon(ctx, role, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(r, r);
  ctx.fillStyle = ROLES[role].color;
  const poly = (points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  if (role === 'exp') {
    poly([[0.9, -0.9], [0.55, -0.15], [-0.25, 0.65], [-0.65, 0.25], [0.15, -0.55]]);
    poly([[-0.75, 0], [0, 0.75], [-0.2, 0.95], [-0.95, 0.2]]);
    poly([[-0.55, 0.4], [-0.4, 0.55], [-0.75, 0.9], [-0.9, 0.75]]);
  } else if (role === 'jungle') {
    for (const dx of [-0.6, 0, 0.6]) poly([[dx + 0.3, -0.95], [dx + 0.18, 0.2], [dx - 0.3, 0.95], [dx - 0.1, -0.1]]);
  } else if (role === 'mid') {
    poly([[0, -1], [0.28, -0.28], [1, 0], [0.28, 0.28], [0, 1], [-0.28, 0.28], [-1, 0], [-0.28, -0.28]]);
  } else if (role === 'gold') {
    ctx.beginPath();
    ctx.arc(0, 0, 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5200';
    poly([[0, -0.52], [0.45, 0], [0, 0.52], [-0.45, 0]]);
  } else {
    poly([[0, -0.98], [0.85, -0.6], [0.68, 0.38], [0, 0.98], [-0.68, 0.38], [-0.85, -0.6]]);
    ctx.fillStyle = '#0b3346';
    poly([[0, -0.5], [0.4, 0.05], [0.12, 0.05], [0.12, 0.45], [-0.12, 0.45], [-0.12, 0.05], [-0.4, 0.05]]);
  }
  ctx.restore();
}

function drawName(ctx, W, H, item) {
  const size = item.size * Math.min(W, H);
  const x = item.x * W;
  const y = item.y * H;
  ctx.save();
  ctx.font = `700 ${size}px ${FONT}`;
  const textWidth = item.text ? ctx.measureText(item.text).width : 0;
  const width = Math.max(textWidth + size * 0.8, item.plateWidth * size);
  const height = size * 1.4;
  if (item.plate > 0) {
    // Latar nama untuk menutupi tulisan lama pada screenshot
    ctx.globalAlpha = item.plate;
    ctx.fillStyle = item.plateColor;
    roundRect(ctx, x - width / 2, y - height / 2, width, height, size * 0.22);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (item.text) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,.7)';
    ctx.shadowBlur = size * 0.16;
    ctx.shadowOffsetY = size * 0.06;
    ctx.lineWidth = Math.max(2, size * 0.09);
    ctx.strokeStyle = 'rgba(5,10,25,.8)';
    ctx.strokeText(item.text, x, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, x, y);
  }
  ctx.restore();
  return [x - width / 2, y - height / 2, width, height];
}

function drawRole(ctx, W, H, item) {
  const size = item.roleSize * Math.min(W, H);
  const x = item.roleX * W;
  const y = item.roleY * H;
  const role = ROLES[item.role];
  ctx.save();
  ctx.font = `700 ${size * 0.62}px ${FONT}`;
  const label = item.roleText ? role.name : '';
  const labelWidth = label ? ctx.measureText(label).width + size * 0.4 : 0;
  const width = size * 1.3 + labelWidth;
  const left = x - width / 2;
  ctx.fillStyle = 'rgba(7,16,36,.92)';
  roundRect(ctx, left, y - size * 0.65, width, size * 1.3, size * 0.28);
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.strokeStyle = role.color;
  ctx.stroke();
  roleIcon(ctx, item.role, left + size * 0.65, y, size * 0.45);
  if (label) {
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, left + size * 1.3, y + size * 0.03);
  }
  ctx.restore();
  return [left, y - size * 0.65, width, size * 1.3];
}

/* Mengembalikan kotak tiap elemen (untuk digeser dengan jari) */
export function renderLobby(canvas, { background, character, charPos, items }) {
  const { width: W, height: H } = canvasSize(background);
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  const boxes = [];
  ctx.clearRect(0, 0, W, H);

  if (background) ctx.drawImage(background, 0, 0, W, H);
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b2c55');
    g.addColorStop(1, '#0a1124');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#8fa4d4';
    ctx.textAlign = 'center';
    ctx.font = `600 56px ${FONT}`;
    ctx.fillText('Pilih gambar lobby dari galeri', W / 2, H * 0.4);
  }

  if (character) {
    const h = H * charPos.scale;
    const w = (character.width / character.height) * h;
    const x = charPos.x * W - w / 2;
    const y = charPos.y * H - h / 2;
    ctx.drawImage(character, x, y, w, h);
    boxes.push({ key: 'char', box: [x, y, w, h] });
  }

  for (const item of items) {
    boxes.push({ key: `name:${item.id}`, box: drawName(ctx, W, H, item) });
    if (item.role) boxes.push({ key: `role:${item.id}`, box: drawRole(ctx, W, H, item) });
  }
  return boxes;
}
