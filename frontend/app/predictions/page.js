'use client';

import { useState, useEffect } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../lib/api';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const RISK_COLORS = { Critical: '#ef4444', High: '#f97316', Medium: '#f59e0b', Low: '#22c55e' };
const TREND_ICONS = { increasing: '📈', stable: '➡️', decreasing: '📉' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-xl text-sm">
      <div className="font-semibold text-slate-700 dark:text-slate-200 mb-1">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="text-slate-500 dark:text-slate-400">{p.name}: <strong className="text-slate-800 dark:text-white">{p.value}</strong></div>
      ))}
    </div>
  );
};

export default function PredictionsPage() {
  const [demand, setDemand] = useState([]);
  const [shortages, setShortages] = useState(null);
  const [recurring, setRecurring] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('demand');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [d, s, r] = await Promise.all([
        api.getDemandPredictions(),
        api.getVolunteerShortages(),
        api.getRecurringIssues(),
      ]);
      setDemand(d); setShortages(s); setRecurring(r);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const tabs = [
    { id: 'demand', icon: 'trending_up', label: 'Demand Forecast' },
    { id: 'shortage', icon: 'group_off', label: 'Volunteer Gaps' },
    { id: 'recurring', icon: 'refresh', label: 'Recurring Issues' },
  ];

  const riskBadge = (r) => r === 'Critical' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : r === 'High' ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20' : r === 'Medium' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fadeInUp">
        <div>
          <div className="inline-flex items-center gap-2 bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 text-xs font-semibold px-3 py-1 rounded-full border border-violet-100 dark:border-violet-500/20 mb-3">
            <M icon="auto_awesome" className="text-sm" /> Predictive Intelligence
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">AI Predictions</h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">ML-powered forecasting of demand zones, shortages, and patterns</p>
        </div>
        <button onClick={fetchAll} disabled={loading} className="inline-flex items-center gap-1.5 glass-card !rounded-full px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition-all">
          <M icon="refresh" className="text-lg" /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 animate-fadeInUp stagger-1">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
              tab === t.id ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/20' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}>
            <M icon={t.icon} className="text-lg" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-48 skeleton" />)}
        </div>
      ) : (
        <>
          {tab === 'demand' && (
            <div className="space-y-5 animate-fadeIn">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Critical Zones', value: demand.filter(d => d.risk_level === 'Critical').length, color: 'text-red-600 dark:text-red-400' },
                  { label: 'High Risk', value: demand.filter(d => d.risk_level === 'High').length, color: 'text-orange-600 dark:text-orange-400' },
                  { label: 'Tracked Areas', value: demand.length, color: 'text-slate-900 dark:text-white' },
                  { label: 'Improving', value: demand.filter(d => d.trend === 'decreasing').length, color: 'text-emerald-600 dark:text-emerald-400' },
                ].map((s, i) => (
                  <div key={s.label} className={`glass-card p-5 animate-fadeInUp stagger-${i + 1}`}>
                    <div className="text-sm text-slate-400 dark:text-slate-500">{s.label}</div>
                    <div className={`text-2xl font-extrabold ${s.color} tabular-nums`}>{s.value}</div>
                  </div>
                ))}
              </div>

              {demand.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">Area Demand Scores</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Higher score = more urgent resource demand</p>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={demand.slice(0, 10)} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                      <YAxis dataKey="area" type="category" width={140} stroke="#94a3b8" fontSize={11} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="demand_score" radius={[0, 8, 8, 0]} name="Demand Score">
                        {demand.slice(0, 10).map((e, i) => <Cell key={i} fill={RISK_COLORS[e.risk_level] || '#f59e0b'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {demand.map((z, i) => (
                  <div key={i} className={`glass-card p-5 animate-fadeInUp stagger-${Math.min(i + 1, 8)}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="font-bold text-slate-800 dark:text-white">{z.area}</div>
                        <span className={`text-[11px] font-semibold border px-2 py-0.5 rounded-full mt-1 inline-block ${riskBadge(z.risk_level)}`}>{z.risk_level}</span>
                      </div>
                      <div className="text-2xl font-extrabold tabular-nums" style={{ color: RISK_COLORS[z.risk_level] }}>{z.demand_score}</div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
                      <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2"><div className="text-slate-400">Reports</div><div className="font-bold text-slate-700 dark:text-slate-300">{z.total_reports}</div></div>
                      <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2"><div className="text-slate-400">Recent</div><div className="font-bold text-slate-700 dark:text-slate-300">{z.recent_reports}</div></div>
                      <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2"><div className="text-slate-400">Trend</div><div className="font-bold text-slate-700 dark:text-slate-300">{TREND_ICONS[z.trend]} {z.trend}</div></div>
                    </div>
                    <div className="text-xs text-slate-400">
                      Dominant: <strong className="text-slate-600 dark:text-slate-300 capitalize">{z.dominant_issue}</strong> · Avg: <strong className="text-slate-600 dark:text-slate-300">{z.avg_priority}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'shortage' && shortages && (
            <div className="space-y-5 animate-fadeIn">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className={`glass-card p-5 ${shortages.overall_status === 'Shortage' ? '!border-red-200 dark:!border-red-500/20' : '!border-emerald-200 dark:!border-emerald-500/20'}`}>
                  <div className="text-sm text-slate-400">Overall Status</div>
                  <div className={`text-2xl font-extrabold ${shortages.overall_status === 'Shortage' ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{shortages.overall_status}</div>
                </div>
                <div className="glass-card p-5"><div className="text-sm text-slate-400">Active Demand</div><div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{shortages.total_demand}</div></div>
                <div className="glass-card p-5"><div className="text-sm text-slate-400">Available Supply</div><div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{shortages.total_supply}</div></div>
              </div>

              {shortages.by_category.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">Supply vs Demand</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Volunteer availability gaps per issue type</p>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={shortages.by_category}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="issue_type" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="demand" fill="#ef4444" name="Demand" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="supply" fill="#22c55e" name="Supply" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {shortages.by_category.map((c, i) => (
                  <div key={i} className="glass-card p-5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-bold text-slate-800 dark:text-white capitalize">{c.issue_type}</div>
                      <span className={`text-[11px] font-semibold border px-2 py-0.5 rounded-full ${c.shortage_level === 'Critical' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : c.shortage_level === 'Moderate' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'}`}>
                        {c.shortage_level}
                      </span>
                    </div>
                    <div className="flex gap-4 text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Demand: <strong className="text-red-600 dark:text-red-400">{c.demand}</strong></span>
                      <span className="text-slate-500 dark:text-slate-400">Supply: <strong className="text-emerald-600 dark:text-emerald-400">{c.supply}</strong></span>
                      <span className="text-slate-500 dark:text-slate-400">Gap: <strong className={c.gap > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}>{c.gap > 0 ? `+${c.gap}` : c.gap}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'recurring' && (
            <div className="space-y-4 animate-fadeIn">
              {recurring.length > 0 ? recurring.map((issue, i) => (
                <div key={i} className={`glass-card p-5 animate-fadeInUp stagger-${Math.min(i + 1, 8)}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-bold text-slate-800 dark:text-white">📍 {issue.area} — <span className="capitalize">{issue.issue_type}</span></div>
                      <div className="flex items-center gap-3 mt-2">
                        <span className={`text-[11px] font-semibold border px-2 py-0.5 rounded-full ${riskBadge(issue.severity)}`}>{issue.severity}</span>
                        <span className="text-xs text-slate-400">Reported <strong>{issue.occurrence_count}</strong> times</span>
                        <span className="text-xs text-slate-400">Avg Priority: <strong>{issue.avg_priority}</strong></span>
                      </div>
                    </div>
                    <div className="text-3xl font-extrabold" style={{ color: RISK_COLORS[issue.severity] || '#f59e0b' }}>{issue.occurrence_count}×</div>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl p-3.5 text-sm text-blue-800 dark:text-blue-300">
                    <div className="flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400 mb-1"><M icon="lightbulb" className="text-base" /> AI Recommendation</div>
                    {issue.recommendation}
                  </div>
                </div>
              )) : (
                <div className="glass-card py-20 text-center">
                  <M icon="refresh" className="text-5xl text-slate-300 dark:text-slate-600 mb-4 block mx-auto" />
                  <div className="text-base font-semibold text-slate-500 dark:text-slate-400 mb-1">No recurring patterns detected</div>
                  <p className="text-sm text-slate-400 dark:text-slate-500">More reports needed for pattern recognition.</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
