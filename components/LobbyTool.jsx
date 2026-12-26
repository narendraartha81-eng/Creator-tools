'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { canvasSize, renderLobby, ROLES } from '../lib/lobby';
import { loadFonts, loadImage, saveBlob, toBlob } from '../lib/files';
import { FileButton, Segmented, Slider, ToolLayout } from './ui';

const makeItem = (id, game, kind) => ({
  id,
  kind,
  text: kind === 'name' ? (game === 'ml' ? 'PlayerSatu' : 'SURVIVOR') : '9999',
  color: kind === 'name' ? '#ffffff' : '#ffe27a',
  x: 0.5,
  y: kind === 'name' ? 0.72 : 0.12,
  size: 0.055,
  plate: kind === 'name' ? 0.75 : 0,
  plateColor: '#0a1022',
  plateWidth: 4,
  role: game === 'ml' && kind === 'name' ? 'jungle' : '',
  roleText: true,
  roleX: 0.5,
  roleY: 0.82,
  roleSize: 0.055,
});

export default function LobbyTool({ game }) {
  const canvas = useRef(null);
  const boxes = useRef([]);
  const drag = useRef(null);
  const nextId = useRef(2);
  const [background, setBackground] = useState(null);
  const [character, setCharacter] = useState(null);
  const [charPos, setCharPos] = useState({ x: 0.5, y: 0.55, scale: 0.8 });
  const [items, setItems] = useState(() => [makeItem(1, game, 'name')]);
  const [selected, setSelected] = useState(1);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  const item = items.find((i) => i.id === selected) ?? items[0];
  const update = (patch, id = item.id) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  // Teks dan posisi diingat di perangkat (gambar tidak disimpan)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`lobby2-${game}`));
      if (saved?.length) {
        setItems(saved);
        setSelected(saved[0].id);
        nextId.current = Math.max(...saved.map((i) => i.id)) + 1;
      }
    } catch {}
    loadFonts().then(() => setReady(true));
  }, [game]);

  const firstSave = useRef(true);
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    try {
      localStorage.setItem(`lobby2-${game}`, JSON.stringify(items));
    } catch {}
  }, [items, game]);

  useEffect(() => {
    boxes.current = renderLobby(canvas.current, { background, character, charPos, items });
  }, [background, character, charPos, items, ready]);

  const pick = (setter) => async (file) => {
    try {
      setError('');
      setter(await loadImage(file));
    } catch (e) {
      setError(e.message);
    }
  };

  const toCanvas = (clientX, clientY) => {
    const r = canvas.current.getBoundingClientRect();
    return [((clientX - r.left) * canvas.current.width) / r.width, ((clientY - r.top) * canvas.current.height) / r.height];
  };
  // Elemen paling atas diutamakan
  const hitTest = (px, py) =>
    [...boxes.current].reverse().find(({ box: [x, y, w, h] }) => px >= x - 12 && px <= x + w + 12 && py >= y - 12 && py <= y + h + 12);

  // Halaman tetap bisa di-scroll kecuali jari menyentuh elemen
  useEffect(() => {
    const el = canvas.current;
    const block = (e) => {
      const [px, py] = toCanvas(e.touches[0].clientX, e.touches[0].clientY);
      if (hitTest(px, py)) e.preventDefault();
    };
    el.addEventListener('touchstart', block, { passive: false });
    return () => el.removeEventListener('touchstart', block);
  }, []);

  const onDown = (e) => {
    const [px, py] = toCanvas(e.clientX, e.clientY);
    const hit = hitTest(px, py);
    if (!hit) return;
    const [type, rawId] = hit.key.split(':');
    const id = Number(rawId);
    const { width, height } = canvasSize(background);
    const target = items.find((i) => i.id === id);
    const pos = type === 'char' ? charPos : type === 'name' ? target : { x: target.roleX, y: target.roleY };
    drag.current = { type, id, dx: px / width - pos.x, dy: py / height - pos.y };
    if (id) setSelected(id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const [px, py] = toCanvas(e.clientX, e.clientY);
    const { width, height } = canvasSize(background);
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const x = clamp(px / width - d.dx);
    const y = clamp(py / height - d.dy);
    if (d.type === 'char') setCharPos((c) => ({ ...c, x, y }));
    else update(d.type === 'name' ? { x, y } : { roleX: x, roleY: y }, d.id);
  };
  const onUp = () => (drag.current = null);

  const add = (kind) => {
    const id = nextId.current++;
    const offset = (items.length % 5) * 0.07;
    setItems((list) => [...list, { ...makeItem(id, game, kind), y: 0.3 + offset, roleY: 0.4 + offset }]);
    setSelected(id);
  };
  const remove = () => {
    const rest = items.filter((i) => i.id !== item.id);
    setItems(rest);
    setSelected(rest[0]?.id);
  };

  const download = async () => {
    try {
      saveBlob(await toBlob(canvas.current), `lobby-${game}.png`);
    } catch (e) {
      setError(e.message);
    }
  };

  const { width, height } = canvasSize(background);
  const percent = (v) => `${Math.round(v * 100)}%`;

  return (
    <ToolLayout
      form={
        <>
          <FileButton primary onFile={pick(setBackground)}>1. Pilih gambar lobby dari galeri</FileButton>
          <div className="flex flex-wrap gap-2 [&>*]:flex-1">
            <FileButton onFile={pick(setCharacter)}>2. Tambah karakter (opsional)</FileButton>
            {character && <button className="btn" onClick={() => setCharacter(null)}>Hapus karakter</button>}
          </div>
          {character && (
            <Slider label="Ukuran karakter" value={charPos.scale} min={0.2} max={2} step={0.01} show={percent(charPos.scale)} onChange={(scale) => setCharPos((c) => ({ ...c, scale }))} />
          )}

          <div className="flex gap-2">
            <button className="btn flex-1" onClick={() => add('name')}><Plus size={18} /> Nama</button>
            <button className="btn flex-1" onClick={() => add('text')}><Plus size={18} /> Angka / teks</button>
          </div>

          {!item && <p className="text-sm text-(--muted)">Belum ada teks. Tambahkan nama di atas.</p>}
          {item && (
            <>
              <Segmented label="Yang sedang diedit" value={item.id} onChange={setSelected} options={items.map((i, n) => [i.id, i.text || `Teks ${n + 1}`])} />
              <label className="block">
                <span className="label">{item.kind === 'name' ? 'Nama pemain' : 'Isi teks'}</span>
                <input className="input" maxLength={24} value={item.text} onChange={(e) => update({ text: e.target.value })} />
              </label>
              {item.role && (
                <>
                  <Segmented label="Role" value={item.role} onChange={(role) => update({ role })} options={Object.entries(ROLES).map(([k, r]) => [k, r.name])} />
                  <Segmented label="Tampilan role" value={item.roleText} onChange={(roleText) => update({ roleText })} options={[[true, 'Ikon + tulisan'], [false, 'Ikon saja']]} />
                  <Slider label="Ukuran role" value={item.roleSize} min={0.02} max={0.15} step={0.002} show={percent(item.roleSize)} onChange={(roleSize) => update({ roleSize })} />
                </>
              )}
              <Slider label="Ukuran teks" value={item.size} min={0.015} max={0.15} step={0.001} show={percent(item.size)} onChange={(size) => update({ size })} />
              <Slider label="Latar penutup nama lama" value={item.plate} min={0} max={1} step={0.05} show={percent(item.plate)} onChange={(plate) => update({ plate })} />
              {item.plate > 0 && <Slider label="Lebar latar" value={item.plateWidth} min={2} max={12} step={0.2} onChange={(plateWidth) => update({ plateWidth })} />}
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm">Warna teks <input type="color" value={item.color} onChange={(e) => update({ color: e.target.value })} /></label>
                <label className="flex items-center gap-2 text-sm">Warna latar <input type="color" value={item.plateColor} onChange={(e) => update({ plateColor: e.target.value })} /></label>
              </div>
              <details className="rounded-2xl border border-(--line) px-4 py-3">
                <summary className="cursor-pointer font-semibold">Atur posisi presisi</summary>
                <div className="mt-3 space-y-3">
                  <Slider label="X" value={Math.round(item.x * width)} min={0} max={width} onChange={(v) => update({ x: v / width })} />
                  <Slider label="Y" value={Math.round(item.y * height)} min={0} max={height} onChange={(v) => update({ y: v / height })} />
                  {item.role && (
                    <>
                      <Slider label="X role" value={Math.round(item.roleX * width)} min={0} max={width} onChange={(v) => update({ roleX: v / width })} />
                      <Slider label="Y role" value={Math.round(item.roleY * height)} min={0} max={height} onChange={(v) => update({ roleY: v / height })} />
                    </>
                  )}
                </div>
              </details>
              <button className="btn w-full" onClick={remove}><Trash2 size={18} /> Hapus teks ini</button>
            </>
          )}

          <button className="btn btn-primary" onClick={download} disabled={!background}>Unduh gambar ({width}×{height})</button>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </>
      }
      preview={
        <>
          <canvas ref={canvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className="mx-auto block max-h-[75vh] max-w-full cursor-move rounded-xl" />
          <p className="mt-2 text-center text-xs text-(--muted)">Geser nama, role, dan karakter langsung di gambar.</p>
        </>
      }
    />
  );
}
