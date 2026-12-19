'use client';

import { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const PRIORITY_LEVELS = {
  Critical: { color: 'bg-red-500', text: 'text-red-600', bg: 'bg-red-50 dark:bg-red-500/10', glow: 'priority-glow-high priority-glow-pulse' },
  High: { color: 'bg-orange-500', text: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-500/10', glow: 'priority-glow-high' },
  Medium: { color: 'bg-yellow-500', text: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-500/10', glow: 'priority-glow-medium' },
  Low: { color: 'bg-blue-500', text: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-500/10', glow: 'priority-glow-low' },
};

export default function AlertsPage() {
  const { alerts, acknowledgeAlert, resolveAlert } = useAppContext();
  const [filter, setFilter] = useState('All');
  const [history, setHistory] = useState([
    { time: '10:30 AM', action: 'System triggered Critical Alert for CASE-001' },
    { time: '10:15 AM', action: 'Volunteer reported delay for CASE-015' },
    { time: '09:45 AM', action: 'Escalation Level 1 cleared for CASE-005' },
  ]);

  const handleAcknowledge = (id) => {
    acknowledgeAlert(id);
    toast.success("Alert acknowledged.");
    setHistory(prev => [{ time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}), action: `Acknowledged alert ${id}` }, ...prev]);
  };

  const handleEscalate = (id) => {
    toast.error("Alert escalated to Level 2 Incident Command.");
    setHistory(prev => [{ time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}), action: `Escalated alert ${id}` }, ...prev]);
  };

  const handleResolve = (id) => {
    resolveAlert(id);
    toast.success("Alert resolved.");
    setHistory(prev => [{ time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}), action: `Resolved alert ${id}` }, ...prev]);
  };

  // Filter out resolved alerts unless specifically requested
  const activeAlerts = alerts.filter(a => a.status !== 'Resolved');
  const filteredAlerts = filter === 'All' ? activeAlerts : activeAlerts.filter(a => a.priority === filter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fadeInUp">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Smart Alert System</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Real-time AI-driven monitoring and priority escalations</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-red-500/10 text-red-600 dark:text-red-400 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border border-red-200 dark:border-red-500/20 animate-pulse">
            <span className="w-2 h-2 bg-red-500 rounded-full" />
            {activeAlerts.filter(a => a.priority === 'Critical').length} Critical Alerts
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Alerts List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {['All', 'Critical', 'High', 'Medium', 'Low'].map(p => (
              <button
                key={p}
                onClick={() => setFilter(p)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                  filter === p
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {filteredAlerts.length > 0 ? (
            filteredAlerts.map((alert, idx) => {
              const p = PRIORITY_LEVELS[alert.priority];
              return (
                <div
                  key={alert.id}
                  className={`glass-card p-5 border-l-4 ${p.glow} transition-all animate-fadeInUp`}
                  style={{ borderLeftColor: `var(--ss-${alert.priority.toLowerCase() === 'critical' ? 'danger' : alert.priority.toLowerCase()})` || 'rgba(59, 130, 246, 0.5)' }}
                >
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${p.color}`}>
                          {alert.priority}
                        </span>
                        <span className="text-xs font-mono text-slate-400 dark:text-slate-500">{alert.id}</span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">•</span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">{alert.time}</span>
                      </div>
                      
                      <div>
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{alert.title}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <M icon="location_on" className="text-base" /> {alert.location}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-3 border-y border-slate-100 dark:border-slate-800">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Case ID</div>
                          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{alert.caseId}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Status</div>
                          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{alert.status}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Volunteer</div>
                          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{alert.volunteer}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Escalation</div>
                          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{alert.escalation}</div>
                        </div>
                      </div>

                      <div className={`p-3 rounded-xl ${p.bg} border border-slate-200/50 dark:border-slate-700/50`}>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-1">
                          <M icon="report_problem" className="text-sm" /> Reason for Alert
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{alert.reason}</p>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                        <M icon="lightbulb" className="text-sm" />
                        Recommended: {alert.recommendation}
                      </div>
                    </div>

                    <div className="flex flex-row sm:flex-col gap-2 shrink-0">
                      <button onClick={() => handleAcknowledge(alert.id)} disabled={alert.status === 'Acknowledged'} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/10 disabled:opacity-50">
                        {alert.status === 'Acknowledged' ? <><M icon="done_all" className="text-sm" /> Acknowledged</> : 'Acknowledge'}
                      </button>
                      <button onClick={() => handleEscalate(alert.id)} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all">
                        <M icon="trending_up" className="text-sm" /> Escalate
                      </button>
                      <button onClick={() => handleResolve(alert.id)} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-700/30 text-emerald-700 dark:text-emerald-400 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-all">
                        <M icon="check_circle" className="text-sm" /> Resolve
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="glass-card py-20 text-center">
              <M icon="check_circle" className="text-5xl text-emerald-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">All Clear</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">No active {filter !== 'All' ? filter : ''} alerts found.</p>
            </div>
          )}
        </div>

        {/* Right: Sidebar Panel */}
        <div className="space-y-6">
          {/* Stats */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Alert Statistics</h3>
            <div className="space-y-3">
              {[
                { label: 'Critical', count: 1, color: 'bg-red-500' },
                { label: 'High Priority', count: 2, color: 'bg-orange-500' },
                { label: 'Total Active', count: alerts.length, color: 'bg-blue-500' },
                { label: 'Avg. Response', count: '14m', color: 'bg-slate-400' },
              ].map(stat => (
                <div key={stat.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${stat.color}`} />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{stat.label}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-800 dark:text-white tabular-nums">{stat.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Timeline / History */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center justify-between">
              Recent Activity
              <button className="text-[10px] text-blue-500 hover:underline">Clear History</button>
            </h3>
            <div className="space-y-5 relative">
              <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-slate-100 dark:bg-slate-800" />
              {history.map((h, i) => (
                <div key={i} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-3 h-3 rounded-full bg-blue-500 border-4 border-white dark:border-slate-900 z-10" />
                  <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tabular-nums uppercase tracking-wider">{h.time}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{h.action}</div>
                </div>
              ))}
            </div>
            <button className="w-full mt-6 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all border border-dashed border-slate-200 dark:border-slate-700">
              View Audit Logs
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
