'use client';

/* Buat Sendiri: foto karakter, pilih warna, pilih template */
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadImage } from '../lib/files';
import { loadFonts } from '../lib/draw';
import { COLORS, TEMPLATES, palette, prepareCharacter, sticker } from '../lib/qrisTemplates';
import Cropper, { FULL, toCanvas } from './Cropper';
import { FileButton, Segmented, Slider, ToolLayout } from './ui';

function render(canvas, template, values, scale) {
  canvas.width = Math.round(736 * scale);
  canvas.height = Math.round(template.h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  template.draw(ctx, values);
}

function Thumb({ template, values, active, onClick }) {
  const canvas = useRef(null);
  useEffect(() => render(canvas.current, template, values, 0.28));
  return (
    <button type="button" aria-label={template.name} aria-pressed={active} onClick={onClick} className={`rounded-xl border-2 p-0.5 ${active ? 'border-(--glow)' : 'border-transparent'}`}>
      <canvas ref={canvas} className="block h-auto w-full rounded-lg" />
    </button>
  );
}

export default function QrisCustom({ tabs, qr, qrControls, Preview }) {
  const [photo, setPhoto] = useState(null);
  const [erase, setErase] = useState(true);
  const [editing, setEditing] = useState(false);
  const [color, setColor] = useState(COLORS[0][1]);
  const [id, setId] = useState('m1');
  const [store, setStore] = useState('Nama Toko');
  const [tagline, setTagline] = useState('safe and trusted');
  const [note1, setNote1] = useState('Jangan lupa kirim bukti');
  const [note2, setNote2] = useState('setelah transfer ya!');
  const [zoom, setZoom] = useState(100);
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  const [fonts, setFonts] = useState(false);
  const [message, setMessage] = useState('');
  const canvas = useRef(null);

  useEffect(() => {
    let active = true;
    loadFonts().then(() => active && setFonts(true));
    return () => {
      active = false;
    };
  }, []);

  const c = useMemo(() => palette(color), [color]);
  const prepared = useMemo(() => photo && prepareCharacter(photo, erase), [photo, erase]);
  const art = useMemo(() => prepared && { image: sticker(prepared, c.deep), cut: prepared.cut }, [prepared, c]);
  const template = TEMPLATES.find((t) => t.id === id);
  const values = { c, art, face: prepared?.image, qr, store, tagline, note1, note2, zoom, dx, dy };

  useEffect(() => {
    if (fonts) render(canvas.current, template, values, 1.6);
  });

  const pick = async (file) => {
    try {
      setPhoto({ src: toCanvas(await loadImage(file), 1600), crop: FULL });
      setZoom(100);
      setDx(0);
      setDy(0);
      setMessage('');
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <ToolLayout
      form={
        <>
          {tabs}
          <div className="space-y-2">
            <span className="label">1. Foto karakter</span>
            <div className="flex gap-2">
              <div className="grid flex-1">
                <FileButton primary={!photo} onFile={pick}>
                  {photo ? 'Ganti karakter' : 'Pilih foto karakter'}
                </FileButton>
              </div>
              {photo && (
                <button type="button" className="btn" aria-expanded={editing} onClick={() => setEditing(!editing)}>
                  {editing ? 'Selesai' : 'Potong'}
                </button>
              )}
            </div>
            {message && <p className="text-sm text-red-400">{message}</p>}
            {photo && editing && <Cropper src={photo.src} crop={photo.crop} onChange={setPhoto} />}
            {prepared && !prepared.transparent && (
              <>
                <Segmented label="Hapus latar polos" options={[[true, 'Ya'], [false, 'Tidak']]} value={erase} onChange={setErase} />
                {erase && !prepared.cut && <p className="text-sm opacity-70">Latarnya ramai, jadi dipasang seperti kartu foto. Pakai foto PNG tanpa latar supaya jadi stiker.</p>}
              </>
            )}
          </div>

          <div>
            <span className="label">2. Warna</span>
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map(([name, hex]) => (
                <button key={hex} type="button" aria-label={name} aria-pressed={color === hex} onClick={() => setColor(hex)} className={`size-9 rounded-full border-2 ${color === hex ? 'border-white' : 'border-transparent'}`} style={{ background: hex }} />
              ))}
              <label className="btn relative">
                Warna lain
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
              </label>
            </div>
          </div>

          <div>
            <span className="label">3. Template</span>
            <div className="grid grid-cols-3 gap-2">
              {fonts && TEMPLATES.map((t) => <Thumb key={t.id} template={t} values={{ ...values, qr: null }} active={id === t.id} onClick={() => setId(t.id)} />)}
            </div>
          </div>

          {photo && (
            <>
              <Slider label="Ukuran karakter" min={50} max={200} value={zoom} show={`${zoom}%`} onChange={setZoom} />
              <Slider label="Geser kiri kanan" min={-40} max={40} value={dx} onChange={setDx} />
              <Slider label="Geser atas bawah" min={-40} max={40} value={dy} onChange={setDy} />
            </>
          )}

          <label className="block">
            <span className="label">Nama toko / JB</span>
            <input className="input" value={store} maxLength={20} onChange={(e) => setStore(e.target.value)} />
          </label>
          {id === 'm1' && (
            <label className="block">
              <span className="label">Tulisan kecil</span>
              <input className="input" value={tagline} maxLength={28} onChange={(e) => setTagline(e.target.value)} />
            </label>
          )}
          {['m1', 'm2', 'm3', 'm5'].includes(id) && (
            <div>
              <span className="label">Catatan</span>
              <div className="space-y-2">
                <input className="input" aria-label="Catatan baris 1" value={note1} maxLength={34} onChange={(e) => setNote1(e.target.value)} />
                <input className="input" aria-label="Catatan baris 2" value={note2} maxLength={34} onChange={(e) => setNote2(e.target.value)} />
              </div>
            </div>
          )}
          {qrControls}
        </>
      }
      preview={<Preview canvas={canvas} ready={Boolean(fonts && qr)} error={false} file={`qris-buatan-${id}.png`} />}
    />
  );
}
