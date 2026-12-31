'use client';

/* Lobby ML: foto lobby asli (nama lama sudah dibersihkan), nama, foto profil, dan rank bisa diganti. */
import { useEffect, useRef, useState } from 'react';
import { saveBlob, toBlob } from '../lib/files';

const W = 1920;
const H = 888;
const FONT = '18.8px RelicLobby, "Open Sans", sans-serif';

/* bagian dalam tiap jenis bingkai, diukur dari titik tengah bendera */
const SHAPES = {
  crown: [[-2, -1], [27, -1], [33, 8], [51, 13], [69, 8], [75, -1], [101, -1], [101, 93], [72, 93], [51, 81], [30, 93], [-2, 93]],
  wings: [[9, -5], [35, -5], [41, 6], [49, 13], [57, 6], [64, -5], [102, -5], [101, 22], [99, 47], [94, 72], [87, 89], [74, 95], [59, 92], [49, 85], [39, 92], [24, 95], [9, 89], [2, 74], [0, 52], [3, 22]],
  star: [[3, 2], [70, 2], [77, 18], [90, 30], [107, 32], [103, 98], [39, 100], [35, 80], [17, 72], [-1, 80], [-3, 20]],
  hero: [[2, 8], [18, 4], [25, 17], [48, 24], [68, 17], [79, 0], [96, 2], [96, 34], [101, 56], [100, 76], [86, 90], [48, 86], [12, 90], [0, 70], [1, 40], [3, 20]],
  badge: [[2, 2], [30, 2], [38, 10], [49, 20], [60, 10], [68, 2], [96, 2], [96, 93], [60, 93], [49, 84], [37, 93], [2, 93]],
  ring: { circle: [49, 42, 45] },
  ringFirst: { circle: [38, 39, 38], scale: 1 },
  lotus: { points: [[4, 9], [59, 7], [66, 15], [77, 17], [77, 66], [61, 71], [46, 63], [36, 71], [26, 63], [11, 73], [3, 66]], scale: 1 },
};

const slotFlags = (a) => a.map(([x, y]) => ({ x, y }));
const PINK = ['crown', 'wings', 'ring', 'hero', 'badge'];
const LOBBIES = [
  {
    id: 1,
    rankY: 420,
    rankX: 1466,
    slots: ['crown', 'wings', 'star', 'hero', 'badge'],
    first: 'ringFirst',
    flags: slotFlags([[232, 220], [448, 220], [665, 220], [882, 220], [1099, 220]]),
    plateY: 351,
    listX: 1490,
    listFlags: slotFlags([[1359, 218], [1358, 341], [1360, 464], [1360, 586], [1358, 712]]),
    listY: [220, 347, 467, 590, 717],
  },
  {
    id: 2,
    rankY: 422,
    rankX: 1466,
    slots: PINK,
    first: 'lotus',
    flags: slotFlags([[238, 228], [453, 228], [670, 228], [888, 228], [1104, 228]]),
    plateY: 354,
    listX: 1490,
    listFlags: slotFlags([[1359, 219], [1359, 346], [1360, 466], [1360, 588], [1358, 712]]),
    listY: [222, 351, 470, 593, 717],
  },
  {
    id: 3,
    rankY: 429,
    rankX: 1512,
    slots: PINK,
    first: 'lotus',
    flags: slotFlags([[235, 229], [449, 229], [666, 228], [882, 228], [1098, 229]]),
    plateY: 358,
    listX: 1536,
    listFlags: slotFlags([[1406, 218], [1404, 345], [1406, 466], [1406, 588], [1404, 710]]),
    listY: [221, 350, 469, 591, 716],
  },
];

/* 0-4 = lima pemain di lobby (pemain 2-5 juga muncul di daftar teman), 5 = teman paling atas */
const PEOPLE = ['Pemain 1 (pemilik lobby)', 'Pemain 2', 'Pemain 3', 'Pemain 4', 'Pemain 5', 'Teman paling atas'];
const START = ['Nama 1', 'Nama 2', 'Nama 3', 'Nama 4', 'Nama 5', 'Nama Teman'];
/* [file, warna cahaya, sebutan] */
const RANKS = [['ungu', '184,107,255', 'ungu'], ['putih', '240,212,255', 'putih'], ['oranye', '255,154,46', 'oranye'], ['biru', '72,198,255', 'biru']];
const LIST_RANK_Y = [258, 381, 500, 621, 750];

/* tutup logo lama dengan latar bersih, beri cahaya sewarna, lalu gambar logo pilihan */
function emblem(ctx, clean, icon, key, cx, cy, h, [bx, by, bw, bh]) {
  ctx.drawImage(clean, bx, by, bw, bh, bx, by, bw, bh);
  const color = RANKS.find((r) => r[0] === key)[1];
  const glow = ctx.createRadialGradient(cx, cy + h * 0.1, 0, cx, cy + h * 0.1, h * 0.7);
  glow.addColorStop(0, `rgba(${color},.55)`);
  glow.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(bx, by, bw, bh);
  const w = (h * icon.width) / icon.height;
  ctx.drawImage(icon, cx - w / 2, cy - h / 2, w, h);
}

function avatar(ctx, base, photo, flag, key, listed) {
  if (!photo) return;
  const shape = SHAPES[key];
  const s = listed ? shape.scale || 0.82 : 1;
  const path = new Path2D();
  let box;
  if (shape.circle) {
    const [dx, dy, r] = shape.circle;
    const cx = flag.x + dx * s;
    const cy = flag.y + dy * s;
    path.arc(cx, cy, r * s, 0, Math.PI * 2);
    box = [cx - r * s, cy - r * s, r * 2 * s, r * 2 * s];
  } else {
    const points = (shape.points || shape).map(([dx, dy]) => [flag.x + dx * s, flag.y + dy * s]);
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  }
  const [x, y, w, h] = box;
  const fit = Math.max(w / photo.width, h / photo.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 770); /* baris teman terakhir terpotong, sama seperti di game */
  ctx.clip();
  ctx.clip(path);
  ctx.drawImage(photo, x + (w - photo.width * fit) / 2, y + (h - photo.height * fit) / 2, photo.width * fit, photo.height * fit);
  ctx.restore();
  /* bendera tetap di atas foto */
  ctx.save();
  ctx.beginPath();
  ctx.arc(flag.x, flag.y, listed ? 15 : 17, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(base, 0, 0);
  ctx.restore();
}

/* papan nama: ujung kiri (ikon), tengah diulur, ujung kanan */
function plate(ctx, sprite, name, at, cy, h, centered) {
  ctx.save();
  ctx.font = FONT;
  const text = ctx.measureText(name).width;
  const w = Math.min(198, Math.max(48, text + (name ? 49 : 0)));
  const x = centered ? at - w / 2 : at;
  const y = cy - h / 2;
  ctx.beginPath();
  [[4, 0], [w - 5, 0], [w, h / 2], [w - 7, h], [4, h], [0, h / 2]].forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)));
  ctx.clip();
  ctx.drawImage(sprite, 33, 0, 1, 25, x + 33, y, w - 47, h);
  ctx.drawImage(sprite, 0, 0, 34, 25, x, y, 34, h);
  ctx.drawImage(sprite, 146, 0, 14, 25, x + w - 14, y, 14, h);
  ctx.fillStyle = '#f4f0e4';
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 1;
  ctx.textBaseline = 'alphabetic';
  ctx.translate(x + 34, cy + 6.5);
  ctx.scale(Math.min(1, (w - 49) / (text || 1)), 1);
  ctx.fillText(name, 0, 0);
  ctx.restore();
}

function render(canvas, { lobby, base, sprite, names, photos, ranks, clean, icons }) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  if (!base || !sprite) return;
  ctx.drawImage(base, 0, 0);
  const ready = (person) => ranks[person] && clean && icons[ranks[person]];
  lobby.slots.forEach((key, i) => {
    if (ready(i)) {
      const cx = lobby.flags[i].x + 50;
      emblem(ctx, clean, icons[ranks[i]], ranks[i], cx, lobby.rankY, 114, [cx - 76, lobby.rankY - 77, 152, 156]);
    }
    avatar(ctx, base, photos[i], lobby.flags[i], key, false);
    plate(ctx, sprite, names[i], lobby.flags[i].x + 49, lobby.plateY, 25, true);
  });
  /* daftar teman: teman paling atas lalu pemain 2-5 */
  [5, 1, 2, 3, 4].forEach((person, row) => {
    avatar(ctx, base, photos[person], lobby.listFlags[row], row ? lobby.slots[person] : lobby.first, true);
    plate(ctx, sprite, names[person], lobby.listX, lobby.listY[row], 24, false);
    if (ready(person)) {
      const cy = LIST_RANK_Y[row];
      emblem(ctx, clean, icons[ranks[person]], ranks[person], lobby.rankX, cy, 34, [lobby.rankX - 21, cy - 22, 42, 44]);
    }
  });
}

function useImage(src) {
  const [state, setState] = useState({ img: null, src: '' });
  useEffect(() => {
    let active = true;
    if (!src) return undefined;
    const next = new Image();
    next.onload = () => active && setState({ img: next, src });
    next.onerror = () => active && setState({ img: null, src, error: true });
    next.src = src;
    return () => {
      active = false;
    };
  }, [src]);
  return state.src === src ? state : { img: null };
}

export default function LobbyMLTool() {
  const [id, setId] = useState(1);
  const [names, setNames] = useState(START);
  const [photos, setPhotos] = useState(Array(6).fill(null));
  const [ranks, setRanks] = useState(Array(6).fill(''));
  const [font, setFont] = useState(false);
  const [message, setMessage] = useState('');
  const canvas = useRef(null);
  const lobby = LOBBIES[id - 1];
  const { img: base, error } = useImage(`/lobbyml/l${id}.webp`);
  const { img: sprite } = useImage('/lobbyml/plate.png');
  /* latar bersih baru dimuat kalau ada rank yang diganti */
  const { img: clean } = useImage(ranks.some(Boolean) ? `/lobbyml/l${id}-bersih.webp` : '');
  const { img: ungu } = useImage('/lobbyml/rank-ungu.webp');
  const { img: putih } = useImage('/lobbyml/rank-putih.webp');
  const { img: oranye } = useImage('/lobbyml/rank-oranye.webp');
  const { img: biru } = useImage('/lobbyml/rank-biru.webp');

  useEffect(() => {
    document.fonts.load(FONT).catch(() => {}).then(() => setFont(true));
  }, []);
  useEffect(() => {
    render(canvas.current, { lobby, base, sprite, names, photos, ranks, clean, icons: { ungu, putih, oranye, biru } });
  }, [lobby, base, sprite, names, photos, ranks, clean, ungu, putih, oranye, biru, font]);

  const set = (list, i, value) => list.map((v, j) => (j === i ? value : v));
  const pick = async (i, file) => {
    setMessage('');
    try {
      const photo = await createImageBitmap(file);
      setPhotos((p) => set(p, i, photo));
    } catch {
      setMessage('Foto tidak bisa dibuka. Coba JPG atau PNG.');
    }
  };
  const file = `lobby-ml-${id}.png`;
  const download = async () => saveBlob(await toBlob(canvas.current), file);
  const share = async () => {
    try {
      const image = new File([await toBlob(canvas.current)], file, { type: 'image/png' });
      if (!navigator.canShare?.({ files: [image] })) throw new Error('unsupported');
      await navigator.share({ files: [image] });
    } catch (e) {
      if (e.name !== 'AbortError') setMessage('Browser ini belum bisa membagikan gambar. Pakai Download.');
    }
  };

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      {/* pratinjau menempel di atas supaya perubahan langsung terlihat */}
      <div className="card sticky top-16 z-10 p-2">
        <canvas ref={canvas} width={W} height={H} className="block h-auto w-full rounded-xl" />
        {error && <p role="alert" className="p-2 text-sm text-(--muted)">Gambar gagal dimuat. Cek internet lalu muat ulang.</p>}
      </div>
      <div className="card space-y-4 p-4">
        <div>
          <span className="label">Pilih lobby</span>
          <div className="grid grid-cols-3 gap-2">
            {LOBBIES.map((l) => (
              <button key={l.id} type="button" aria-label={`Lobby ${l.id}`} aria-pressed={id === l.id} onClick={() => setId(l.id)} className={`overflow-hidden rounded-lg border-2 ${id === l.id ? 'border-(--accent)' : 'border-transparent'}`}>
                <img src={`/lobbyml/l${l.id}-t.webp`} alt="" className="aspect-[1920/888] w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        {PEOPLE.map((label, i) => (
          <div key={label}>
            <span className="label">{label}</span>
            <div className="flex items-center gap-2">
              <label className="btn relative shrink-0 !px-4" aria-label={`Foto ${label}`}>
                {photos[i] ? 'Ganti foto' : 'Pilih foto'}
                <input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  onChange={(e) => {
                    const chosen = e.target.files?.[0];
                    e.target.value = '';
                    if (chosen) pick(i, chosen);
                  }}
                />
              </label>
              <input className="input min-w-0" aria-label={`Nama ${label}`} placeholder="Nama" maxLength={18} value={names[i]} onChange={(e) => setNames(set(names, i, e.target.value))} />
              {photos[i] && <button type="button" className="btn shrink-0 !px-4" aria-label={`Hapus foto ${label}`} onClick={() => setPhotos(set(photos, i, null))}>✕</button>}
            </div>
            <div className="mt-2 flex items-center gap-1.5" role="group" aria-label={`Rank ${label}`}>
              <button type="button" aria-pressed={!ranks[i]} onClick={() => setRanks(set(ranks, i, ''))} className={`h-12 rounded-xl border-2 bg-(--fill) px-3 text-xs font-semibold ${ranks[i] ? 'border-transparent' : 'border-(--accent)'}`}>Rank asli</button>
              {RANKS.map(([key, , name]) => (
                <button key={key} type="button" aria-label={`Rank ${name}`} aria-pressed={ranks[i] === key} onClick={() => setRanks(set(ranks, i, key))} className={`grid size-12 place-items-center rounded-xl border-2 bg-(--fill) ${ranks[i] === key ? 'border-(--accent)' : 'border-transparent'}`}>
                  <img src={`/lobbyml/rank-${key}.webp`} alt="" className="h-9 w-auto" />
                </button>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className="btn btn-primary" onClick={download}>Download PNG</button>
        <button type="button" className="btn w-full" onClick={share}>Bagikan</button>
        {message && <p role="status" className="text-sm text-(--muted)">{message}</p>}
      </div>
    </div>
  );
}
