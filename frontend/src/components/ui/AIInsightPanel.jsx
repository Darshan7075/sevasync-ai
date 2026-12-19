'use client';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function AIInsightPanel({ insights }) {
  const cards = insights?.cards || [];
  return (
    <div className="glass-card p-6 overflow-hidden">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-[11px] font-extrabold px-3 py-1 rounded-full border border-blue-100">
            <M icon="psychology" className="text-sm" /> AI Insights
          </div>
          <div className="mt-2 text-lg font-extrabold text-slate-900 dark:text-slate-100">Smart recommendations</div>
          <div className="text-xs text-slate-400">Actionable highlights powered by SevaSync AI</div>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-[var(--ss-shadow-md)]">
          <M icon="auto_awesome" className="text-2xl" />
        </div>
      </div>

      <div className="grid gap-3">
        {cards.map((c, i) => (
          <div key={i} className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-700 bg-white/70 dark:bg-slate-900/30">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                c.tone === 'danger' ? 'bg-red-50 text-red-600' :
                c.tone === 'warn' ? 'bg-amber-50 text-amber-600' :
                c.tone === 'success' ? 'bg-emerald-50 text-emerald-600' :
                'bg-blue-50 text-blue-600'
              }`}>
                <M icon={c.icon || 'lightbulb'} className="text-xl" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{c.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-300 mt-1 leading-relaxed">{c.body}</div>
              </div>
            </div>
          </div>
        ))}
        {!cards.length && (
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 text-sm text-slate-500">
            Add demo data to generate AI insights.
          </div>
        )}
      </div>
    </div>
  );
}

