'use client';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const TYPE = {
  report: { icon: 'assignment', dot: 'bg-blue-500' },
  assignment: { icon: 'link', dot: 'bg-emerald-500' },
  completed: { icon: 'task_alt', dot: 'bg-emerald-500' },
  warning: { icon: 'warning', dot: 'bg-amber-500' },
};

export default function Timeline({ items = [] }) {
  if (!items.length) {
    return (
      <div className="glass-card p-6">
        <div className="text-sm font-semibold text-slate-500">No recent activity</div>
        <div className="text-xs text-slate-400 mt-1">Actions will appear here as reports and assignments progress.</div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-base font-extrabold text-slate-900 dark:text-slate-100">Activity Timeline</div>
          <div className="text-xs text-slate-400">Recent actions across the system</div>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800/40 flex items-center justify-center text-slate-500">
          <M icon="history" className="text-xl" />
        </div>
      </div>

      <div className="space-y-4">
        {items.slice(0, 8).map((it, idx) => {
          const t = TYPE[it.type] || TYPE.report;
          return (
            <div key={idx} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-9 h-9 rounded-2xl ${t.dot} text-white flex items-center justify-center shadow-sm`}>
                  <M icon={t.icon} className="text-xl" />
                </div>
                {idx < Math.min(items.length, 8) - 1 && <div className="w-px flex-1 bg-slate-200 dark:bg-slate-700/70 mt-2" />}
              </div>
              <div className="flex-1 min-w-0 pt-1">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{it.title}</div>
                {it.subtitle && <div className="text-xs text-slate-400 mt-0.5">{it.subtitle}</div>}
              </div>
              {it.time && <div className="text-[11px] text-slate-400 pt-1">{it.time}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

