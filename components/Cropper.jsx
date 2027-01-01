'use client';

/* Alat potong seperti di galeri HP: tarik sudut atau sisinya, geser bagian dalamnya. */
import { useEffect, useRef } from 'react';

export const FULL = { x: 0, y: 0, w: 1, h: 1 };
const MIN = 0.08;
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

/* foto dikecilkan seperlunya supaya HP tidak berat */
export function toCanvas(img, max = 2200) {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function rotate(src) {
  const canvas = document.createElement('canvas');
  canvas.width = src.height;
  canvas.height = src.width;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(src, 0, 0);
  return canvas;
}

export default function Cropper({ src, crop, onChange }) {
  const view = useRef(null);
  const frame = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const el = view.current;
    const k = Math.min(1, 900 / Math.max(src.width, src.height));
    el.width = Math.round(src.width * k);
    el.height = Math.round(src.height * k);
    el.getContext('2d').drawImage(src, 0, 0, el.width, el.height);
  }, [src]);

  const start = (handle) => (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { handle, x: e.clientX, y: e.clientY, crop };
  };

  const move = (e) => {
    if (!drag.current) return;
    const { handle, x, y, crop: c } = drag.current;
    const size = frame.current.getBoundingClientRect();
    const dx = (e.clientX - x) / size.width;
    const dy = (e.clientY - y) / size.height;
    let [left, top, right, bottom] = [c.x, c.y, c.x + c.w, c.y + c.h];
    if (handle === 'move') {
      const mx = clamp(dx, -left, 1 - right);
      const my = clamp(dy, -top, 1 - bottom);
      [left, top, right, bottom] = [left + mx, top + my, right + mx, bottom + my];
    } else {
      if (handle.includes('w')) left = clamp(left + dx, 0, right - MIN);
      if (handle.includes('e')) right = clamp(right + dx, left + MIN, 1);
      if (handle.includes('n')) top = clamp(top + dy, 0, bottom - MIN);
      if (handle.includes('s')) bottom = clamp(bottom + dy, top + MIN, 1);
    }
    onChange({ src, crop: { x: left, y: top, w: right - left, h: bottom - top } });
  };

  const stop = () => {
    drag.current = null;
  };

  return (
    <div className="space-y-2">
      <div ref={frame} className="relative mx-auto select-none overflow-hidden rounded-lg" style={{ maxWidth: `${(55 * src.width) / src.height}vh` }}>
        <canvas ref={view} className="block h-auto w-full" />
        <div
          className="crop-box"
          style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
          onPointerDown={start('move')}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <span className="crop-grid" />
          {HANDLES.map((h) => (
            <span key={h} data-handle={h} className={`crop-handle crop-${h}`} onPointerDown={start(h)} />
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn flex-1" onClick={() => onChange({ src, crop: FULL })}>
          Atur ulang
        </button>
        <button type="button" className="btn flex-1" onClick={() => onChange({ src: rotate(src), crop: FULL })}>
          Putar
        </button>
      </div>
    </div>
  );
}
