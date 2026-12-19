'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function FAB({ href = '/data-input' }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onEsc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <div className="flex flex-col items-end gap-3">
        <div className={`transition-all duration-300 ${open ? 'opacity-100 translate-y-0' : 'opacity-0 pointer-events-none translate-y-2'}`}>
          <div className="glass-card px-4 py-3 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-100 shadow-[var(--ss-shadow-md)]">
            <div className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <M icon="auto_awesome" className="text-xl" />
            </div>
            <div>
              <div className="font-bold">Quick action</div>
              <div className="text-xs text-slate-400">Create a new community report</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpen(v => !v)}
            className="w-12 h-12 rounded-2xl glass-card flex items-center justify-center text-slate-600 dark:text-slate-100 shadow-[var(--ss-shadow-md)]"
            aria-label="Toggle quick actions"
          >
            <M icon={open ? 'close' : 'add'} className="text-2xl" />
          </button>

          <Link
            href={href}
            className="w-14 h-14 rounded-3xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-[var(--ss-shadow-lg)]"
            aria-label="Report Need"
          >
            <M icon="edit_note" className="text-3xl" />
          </Link>
        </div>
      </div>
    </div>
  );
}

