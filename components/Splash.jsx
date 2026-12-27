'use client';

import { useEffect, useRef } from 'react';

/* Animasi pembuka: nama muncul, lalu berpindah ke posisi judul beranda */
export default function Splash({ name, onLeave, onDone }) {
  const overlay = useRef(null);
  const mark = useRef(null);
  const leave = useRef(() => {});

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    let started = false;
    let end;
    leave.current = () => {
      if (started) return;
      started = true;
      const to = document.querySelector('[data-brand]')?.getBoundingClientRect();
      if (to && to.bottom > 0) {
        const from = mark.current.getBoundingClientRect();
        mark.current.animate(
          [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.height / from.height})` }],
          { duration: 620, easing: 'cubic-bezier(.7, 0, .2, 1)', fill: 'forwards' }
        );
      } else {
        mark.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      }
      overlay.current.classList.add('splash-out');
      onLeave?.();
      end = setTimeout(onDone, 640);
    };
    const start = setTimeout(() => leave.current(), 1350);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
    // dijalankan sekali saat web dibuka
  }, []);

  return (
    <div ref={overlay} className="splash" onClick={() => leave.current()} aria-hidden="true">
      <div ref={mark} className="splash-mark">
        {[...name].map((letter, i) => (
          <span key={i} style={{ '--n': i }}>{letter}</span>
        ))}
      </div>
      <p className="splash-by">Developer: Naren</p>
    </div>
  );
}
