'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search area, issue, or report...',
  suggestions = [],
  chips = [],
  onChipToggle,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const ref = useRef(null);

  const filtered = useMemo(() => {
    const q = (value || '').trim().toLowerCase();
    if (!q) return suggestions.slice(0, 6);
    return suggestions
      .filter(s => (s || '').toLowerCase().includes(q))
      .slice(0, 6);
  }, [suggestions, value]);

  useEffect(() => {
    const onDoc = (e) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const commit = (txt) => {
    onChange?.(txt);
    setOpen(false);
    setActiveIdx(-1);
  };

  return (
    <div ref={ref} className={`w-full ${className}`}>
      <div className="glass-card px-4 py-3 flex items-center gap-3 shadow-[var(--ss-shadow-sm)]">
        <div className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <M icon="search" className="text-xl" />
        </div>

        <input
          value={value}
          onChange={(e) => { onChange?.(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, filtered.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, -1)); }
            if (e.key === 'Enter') {
              if (activeIdx >= 0 && filtered[activeIdx]) commit(filtered[activeIdx]);
              else setOpen(false);
            }
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none text-sm md:text-base font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
        />

        {value?.length > 0 && (
          <button
            onClick={() => commit('')}
            className="p-2 rounded-full hover:bg-slate-100/70 dark:hover:bg-slate-800/50 text-slate-400"
            aria-label="Clear search"
          >
            <M icon="close" className="text-lg" />
          </button>
        )}
      </div>

      {chips?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {chips.map((c) => (
            <button
              key={c.id}
              onClick={() => onChipToggle?.(c.id)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all border ${
                c.active
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-200'
                  : 'bg-white/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {open && filtered.length > 0 && (
        <div className="mt-2 glass-card overflow-hidden shadow-[var(--ss-shadow-md)]">
          {filtered.map((s, i) => (
            <button
              key={`${s}-${i}`}
              onClick={() => commit(s)}
              className={`w-full text-left px-4 py-3 text-sm flex items-center gap-3 transition-colors ${
                i === activeIdx ? 'bg-blue-50 dark:bg-slate-800/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <M icon="north_west" className="text-lg text-slate-400" />
              <span className="font-medium text-slate-700 dark:text-slate-100">{s}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

