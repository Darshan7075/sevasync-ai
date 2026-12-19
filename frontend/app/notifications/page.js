'use client';

import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const TYPE_STYLES = {
  critical: { icon: 'error', bg: 'bg-red-50 dark:bg-red-500/10', border: 'border-red-200 dark:border-red-500/20', text: 'text-red-700 dark:text-red-400', iconColor: 'text-red-500' },
  warning: { icon: 'warning', bg: 'bg-amber-50 dark:bg-amber-500/10', border: 'border-amber-200 dark:border-amber-500/20', text: 'text-amber-700 dark:text-amber-400', iconColor: 'text-amber-500' },
  assignment: { icon: 'assignment_ind', bg: 'bg-blue-50 dark:bg-blue-500/10', border: 'border-blue-200 dark:border-blue-500/20', text: 'text-blue-700 dark:text-blue-400', iconColor: 'text-blue-500' },
  info: { icon: 'info', bg: 'bg-slate-50 dark:bg-slate-800', border: 'border-slate-200 dark:border-slate-700', text: 'text-slate-700 dark:text-slate-400', iconColor: 'text-slate-500' },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [notifStates, setNotifStates] = useState({});
  const router = useRouter();

  const fetchNotifs = async () => {
    try {
      const data = await api.getNotifications('admin', 50);
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read && !notifStates[n.id]?.snoozed).length;

  const filtered = notifications.filter(n => {
    const state = notifStates[n.id] || {};
    if (state.snoozed) return false;
    
    const currentType = state.type || n.type;
    const matchesFilter = filter === 'all' ? true : filter === 'unread' ? (!n.is_read && !state.ack) : currentType === filter;
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || n.message.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const markRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      toast.error("Failed to update status.");
    }
  };

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead('admin');
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
      toast.success("All caught up!");
    } catch (err) {
      toast.error("Failed to mark all as read.");
    }
  };

  const handleAction = (n) => {
    if (!n.is_read) markRead(n.id);
    
    let meta = {};
    try { meta = JSON.parse(n.context_data || '{}'); } catch(e) {}

    if (meta.case_id) {
      router.push(`/dashboard?case=${meta.case_id}`);
    } else if (n.type === 'assignment') {
      router.push('/reports');
    } else {
      toast.info("No detailed view available.");
    }
  };

  const handleAcknowledge = (e, id) => {
    e.stopPropagation();
    setNotifStates(prev => ({ ...prev, [id]: { ...prev[id], ack: true } }));
    markRead(id);
    toast.success('Alert Acknowledged');
  };

  const handleEscalate = (e, id, currentType) => {
    e.stopPropagation();
    const escalations = { 'info': 'warning', 'warning': 'critical', 'assignment': 'critical', 'critical': 'critical' };
    const nextType = escalations[currentType] || 'critical';
    if(currentType === 'critical') {
       toast.error('Already at maximum escalation level!');
       return;
    }
    setNotifStates(prev => ({ ...prev, [id]: { ...prev[id], type: nextType } }));
    toast.success('Alert Escalated to ' + nextType.toUpperCase());
  };

  const handleSnooze = (e, id) => {
    e.stopPropagation();
    setNotifStates(prev => ({ ...prev, [id]: { ...prev[id], snoozed: true } }));
    toast.success('Alert snoozed for 15 minutes');
  };

  const getTimeLabel = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - d) / 60000); // mins
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff/60)}h ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fadeInUp">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
             Notification Center
             {unreadCount > 0 && <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-black animate-pulse">{unreadCount} NEW</span>}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage system alerts, assignments, and updates from SevaSync Brain</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="btn-primary inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-2xl text-xs font-black shadow-lg shadow-blue-500/20 transition-all active:scale-95">
              <M icon="done_all" className="text-lg" /> CLEAR ALL
            </button>
          )}
        </div>
      </div>

      {/* Control Bar */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-4 animate-fadeInUp shadow-sm">
        <div className="relative flex-1">
          <M icon="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search alerts or cases..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-none no-scrollbar">
          {['all', 'unread', 'critical', 'assignment', 'warning'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all whitespace-nowrap capitalize ${
                filter === f
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md transform scale-105'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {f === 'all' ? 'Everything' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          [1,2,3,4].map(i => <div key={i} className="h-24 skeleton rounded-2xl" />)
        ) : filtered.length === 0 ? (
          <div className="glass-card py-24 text-center animate-fadeIn shadow-inner border-2 border-dashed border-slate-100 dark:border-slate-800">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <M icon="notifications_off" className="text-4xl text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 dark:text-white">All caught up!</h3>
            <p className="text-sm text-slate-400 mt-1">No pending notifications match your current view.</p>
          </div>
        ) : filtered.map(n => {
          const state = notifStates[n.id] || {};
          const currentType = state.type || n.type;
          const style = TYPE_STYLES[currentType] || TYPE_STYLES.info;
          
          return (
            <div
              key={n.id}
              onClick={() => markRead(n.id)}
              className={`group glass-card p-4 flex gap-4 transition-all duration-300 relative border-l-4 cursor-pointer hover:shadow-md ${n.is_read || state.ack ? 'opacity-70' : 'bg-white/50 dark:bg-slate-900/50 shadow-sm shadow-blue-500/5'}`}
              style={{ borderLeftColor: (n.is_read || state.ack) ? '#94a3b8' : (currentType === 'critical' ? '#ef4444' : currentType === 'warning' ? '#f59e0b' : '#3b82f6') }}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${style.bg} ${style.iconColor}`}>
                <M icon={style.icon} className="text-2xl" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className={`text-sm font-black flex items-center gap-2 ${n.is_read || state.ack ? 'text-slate-600 dark:text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                        {n.title}
                      </h4>
                      {!n.is_read && !state.ack && <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />}
                      {state.ack && <span className="px-1.5 py-0.5 rounded border border-emerald-200 text-[8px] font-black uppercase text-emerald-600 bg-emerald-50 tracking-widest">Acknowledged</span>}
                      {state.type && state.type !== n.type && <span className="px-1.5 py-0.5 rounded border border-red-200 text-[8px] font-black uppercase text-red-600 bg-red-50 tracking-widest">Escalated</span>}
                    </div>
                    <p className={`text-xs mt-1 leading-relaxed ${n.is_read || state.ack ? 'text-slate-500' : 'text-slate-600 dark:text-slate-300'}`}>{n.message}</p>
                  </div>
                  <div className="text-[10px] text-slate-400 font-black tabular-nums shrink-0 ml-3 uppercase tracking-tighter">{getTimeLabel(n.created_at)}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-4">
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleAction(n); }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black rounded-xl transition-all shadow-md shadow-blue-500/10 flex items-center gap-1.5"
                    >
                      {currentType === 'assignment' ? <><M icon="assignment" className="text-[12px]" /> MANAGE TASK</> : <><M icon="visibility" className="text-[12px]" /> VIEW DETAILS</>}
                    </button>
                    <button 
                      onClick={(e) => handleAcknowledge(e, n.id)} 
                      disabled={state.ack}
                      className={`px-4 py-2 text-[10px] font-black rounded-xl transition-all flex items-center gap-1.5 ${state.ack ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 border border-emerald-100 dark:border-emerald-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-emerald-600 hover:text-white'}`}
                    >
                      {state.ack ? <><M icon="check_circle" className="text-[12px]" /> ACKNOWLEDGED</> : <><M icon="done" className="text-[12px]" /> ACKNOWLEDGE</>}
                    </button>
                    {!state.ack && (
                      <>
                        <button 
                          onClick={(e) => handleEscalate(e, n.id, currentType)} 
                          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-black rounded-xl hover:bg-red-600 hover:text-white transition-all flex items-center gap-1.5"
                        >
                          <M icon="trending_up" className="text-[12px]" /> ESCALATE
                        </button>
                        <button 
                          onClick={(e) => handleSnooze(e, n.id)} 
                          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-black rounded-xl hover:bg-amber-500 hover:text-white transition-all flex items-center gap-1.5"
                        >
                          <M icon="snooze" className="text-[12px]" /> SNOOZE
                        </button>
                      </>
                    )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
