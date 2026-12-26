'use client';

export function Segmented({ label, options, value, onChange }) {
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="flex flex-wrap gap-1 rounded-[1.4rem] bg-(--fill) p-1">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            className={`min-w-[3.5rem] flex-1 rounded-full px-1 py-2 text-sm ${value === v ? 'bg-(--selected) font-semibold shadow-sm' : 'font-medium'}`}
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
      <div className="card min-w-0 space-y-4 p-4">{form}</div>
      <div className="card min-w-0 self-start p-3 lg:sticky lg:top-20">
        {preview}
      </div>
    </div>
  );
}
