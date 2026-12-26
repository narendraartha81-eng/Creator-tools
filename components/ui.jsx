'use client';

export function Segmented({ label, options, value, onChange }) {
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="flex flex-wrap gap-1.5 rounded-[1.7rem] border border-(--line) bg-(--card2) p-1.5 shadow-[inset_0_2px_8px_rgba(0,0,0,.14)]">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            className={`min-w-[4.5rem] flex-1 rounded-full border px-2 py-2.5 text-sm font-semibold ${
              value === v ? 'border-(--glow) bg-(--on) shadow-[inset_0_1px_0_var(--rim),0_0_14px_rgba(108,156,255,.5)]' : 'border-transparent bg-(--input)'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, show }) {
  return (
    <label className="block">
      <span className="label">{label}: <b>{show ?? value}</b></span>
      <input type="range" className="w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function FileButton({ children, onFile, primary = false, accept = 'image/*' }) {
  return (
    <label className={`btn relative focus-within:outline-2 focus-within:outline-(--glow) ${primary ? 'btn-primary' : ''}`}>
      {children}
      <input
        type="file"
        accept={accept}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

export function ToolLayout({ form, preview }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[420px_minmax(0,1fr)]">
      <div className="card min-w-0 space-y-4 p-5">{form}</div>
      <div className="card min-w-0 self-start p-4 lg:sticky lg:top-20">
        <div className="rounded-[1.6rem] border border-dashed border-(--line2) p-3">{preview}</div>
      </div>
    </div>
  );
}
