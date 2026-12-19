'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '../context/AppContext';
import dynamic from 'next/dynamic';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function TasksPage() {
  const { tasks, completeTask, volunteers } = useAppContext();
  const [filter, setFilter] = useState('Active');
  const [currentTime, setCurrentTime] = useState(new Date());
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const filteredTasks = useMemo(() => {
    return (tasks || []).filter(t => {
      if (filter === 'Active') return t.status === 'In Progress' || t.status === 'Assigned' || t.status === 'On Route' || t.status === 'Reached';
      return t.status === 'Completed';
    });
  }, [tasks, filter]);

  const getElapsedTime = (startTime) => {
    if (!startTime) return "00:00:00";
    const diff = Math.floor((currentTime - new Date(startTime)) / 1000);
    const h = Math.floor(diff / 3600).toString().padStart(2, '0');
    const m = Math.floor((diff % 3600) / 60).toString().padStart(2, '0');
    const s = (diff % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fadeIn p-4 pb-40">
      {/* ─── COMMAND HEADER ─── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 bg-slate-900 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-20 opacity-5 rotate-12 scale-150"><M icon="rocket_launch" className="text-[15rem]" /></div>
        <div className="relative z-10">
           <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest italic-none">Mission Network Active</span>
           </div>
           <h1 className="text-4xl font-black text-white tracking-tighter leading-none uppercase">Operational Roadmap</h1>
           <p className="text-[11px] font-bold text-slate-400 mt-2 uppercase tracking-widest italic-none">Tracking {filteredTasks.length} Live Deployments across all sectors</p>
        </div>
        <div className="relative z-10 flex bg-white/5 border border-white/10 p-1.5 rounded-2xl">
           {['Active', 'Completed'].map(f => (
             <button
               key={f}
               onClick={() => setFilter(f)}
               className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' : 'text-slate-400 hover:text-white'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      {/* ─── TASKS GRID ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         {filteredTasks.length > 0 ? filteredTasks.map(t => {
           const responder = volunteers.find(v => t.volunteerIds?.includes(v.id)) || {};
           
           // Calculate elapsed time & delay
           const diffSeconds = t.startTime ? Math.floor((currentTime - new Date(t.startTime)) / 1000) : 0;
           const isDelayed = t.status !== 'Completed' && ((t.priority === 'Critical' && diffSeconds > 1200) || (t.priority === 'High' && diffSeconds > 2400));
           
           const h = Math.floor(diffSeconds / 3600).toString().padStart(2, '0');
           const m = Math.floor((diffSeconds % 3600) / 60).toString().padStart(2, '0');
           const s = (diffSeconds % 60).toString().padStart(2, '0');
           const elapsedString = t.status === 'Completed' ? t.finalDuration || `${h}:${m}:${s}` : `${h}:${m}:${s}`;
           
           // Status logic
           let p = t.progress || 0;
           if (t.status === 'Completed') p = 100;
           else if (t.status === 'Reached' || t.status === 'In Progress') p = Math.max(p, 75);
           else if (t.status === 'On Route') p = Math.max(p, 50);
           else if (t.status === 'Assigned') p = Math.max(p, 25);
           else p = Math.max(p, 10);
           
           let stage = 'Assigned';
           if (p >= 100) stage = 'Completed';
           else if (p >= 75) stage = 'On-site action started';
           else if (p >= 50) stage = 'Resource dispatched';
           else if (p >= 25) stage = 'Volunteer confirmed';

           // Mock activity feed based on progress
           const updates = [
             { time: t.startTime || new Date(Date.now() - 3600000).toISOString(), text: `Task assigned to ${responder.name || 'volunteer'}`, icon: 'assignment_ind' }
           ];
           if (p >= 50) updates.unshift({ time: new Date(new Date(t.startTime || Date.now()).getTime() + 10*60000).toISOString(), text: `Resources dispatched to location`, icon: 'local_shipping' });
           if (p >= 75) updates.unshift({ time: new Date(new Date(t.startTime || Date.now()).getTime() + 25*60000).toISOString(), text: `Team reached on-site`, icon: 'location_on' });
           if (p >= 100) updates.unshift({ time: t.updatedAt || new Date().toISOString(), text: `Task completed successfully`, icon: 'check_circle' });
           if (isDelayed) updates.unshift({ time: new Date().toISOString(), text: `Delay detected - no movement recently`, icon: 'warning', color: 'text-rose-500' });

           return (
            <div key={t.id} className={`bg-white dark:bg-slate-900 rounded-[3rem] p-8 border-2 transition-all relative overflow-hidden flex flex-col h-full ${isDelayed ? 'border-rose-500/50 shadow-2xl shadow-rose-500/20' : 'border-slate-100 dark:border-slate-800 shadow-xl hover:shadow-2xl'}`}>
               
               {/* Delay Warning Banner */}
               {isDelayed && (
                 <div className="absolute top-0 left-0 right-0 bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest py-1.5 text-center flex items-center justify-center gap-2">
                   <M icon="warning" className="text-sm" /> Critical Delay Detected
                 </div>
               )}

               <div className={`flex justify-between items-start mb-6 ${isDelayed ? 'mt-4' : ''}`}>
                  <div className="space-y-1">
                     <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-lg">{t.ngo_name || "Goonj Foundation"}</span>
                     </div>
                     <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight leading-tight mt-3">{t.title || 'Emergency Case'}</h3>
                     <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5 mt-1">
                        <M icon="location_on" className="text-[14px] text-slate-400" />
                        {t.full_address || t.area || 'Ward 4 Main Street, Vadodara'}
                     </div>
                  </div>
                  <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shadow-lg ${t.priority === 'Critical' ? 'bg-red-600 shadow-red-500/30' : t.priority === 'High' ? 'bg-amber-500 shadow-amber-500/30' : 'bg-blue-600 shadow-blue-500/20'}`}>
                     {t.priority}
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                     <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                        <M icon="person" className="text-blue-500 text-[14px]" /> Assigned
                     </div>
                     <div className="text-sm font-black text-slate-900 dark:text-white truncate">{responder.name || "Pending..."}</div>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                     <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                        <M icon="timer" className={t.status === 'Completed' ? "text-emerald-500 text-[14px]" : "text-amber-500 text-[14px] animate-pulse"} /> Elapsed Time
                     </div>
                     <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums tracking-wider">{elapsedString}</div>
                  </div>
               </div>

               {/* Progress Bar */}
               <div className="mb-6 p-5 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between items-end mb-3">
                     <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <M icon="donut_large" className="text-[14px] text-blue-500" /> Progress: {p}%
                     </div>
                     <div className={`text-[10px] font-black uppercase tracking-widest ${isDelayed ? 'text-rose-500' : p === 100 ? 'text-emerald-500' : 'text-blue-600'}`}>
                        {stage}
                     </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                     <div 
                        className={`absolute h-full transition-all duration-1000 shadow-lg ${isDelayed ? 'bg-rose-500 shadow-rose-500/50' : p === 100 ? 'bg-emerald-500 shadow-emerald-500/50' : 'bg-blue-600 shadow-blue-500/50'}`} 
                        style={{ width: `${p}%` }} 
                     />
                  </div>
                  <div className="flex justify-between px-1 mt-2">
                     {[0, 25, 50, 75, 100].map(step => (
                        <div key={step} className={`w-1.5 h-1.5 rounded-full ${p >= step ? (isDelayed ? 'bg-rose-500' : p === 100 ? 'bg-emerald-500' : 'bg-blue-600') : 'bg-slate-300 dark:bg-slate-600'}`} />
                     ))}
                  </div>
               </div>

               {/* Live Updates Feed */}
               <div className="mb-8 flex-1">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                     <M icon="rss_feed" className="text-[14px] text-emerald-500" /> Live Activity Feed
                  </div>
                  <div className="space-y-4">
                     {updates.slice(0, 2).map((upd, i) => {
                        const date = new Date(upd.time);
                        const timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
                        return (
                          <div key={i} className="flex gap-4 items-start relative">
                             <div className={`mt-1 w-2 h-2 rounded-full ring-4 ${upd.color ? 'bg-rose-500 ring-rose-100 dark:ring-rose-900/30' : i === 0 ? 'bg-blue-500 ring-blue-100 dark:ring-blue-900/30' : 'bg-slate-300 dark:bg-slate-600 ring-slate-100 dark:ring-slate-800'}`} />
                             {i === 0 && updates.length > 1 && (
                                <div className="absolute left-[3px] top-4 bottom-[-16px] w-0.5 bg-slate-100 dark:bg-slate-800" />
                             )}
                             <div className="flex-1 -mt-1">
                                <div className={`text-[11px] font-black uppercase tracking-widest leading-tight ${upd.color || 'text-slate-800 dark:text-slate-200'}`}>{upd.text}</div>
                                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">[{timeString}]</div>
                             </div>
                          </div>
                        );
                     })}
                  </div>
               </div>

               {/* Operational Controls */}
               <div className="mt-auto flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {t.status !== 'Completed' ? (
                    <>
                       <button 
                         onClick={() => completeTask(t.id)}
                         className="flex-1 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl hover:scale-[1.02] active:scale-95 transition-all shadow-slate-900/10 flex items-center justify-center gap-2"
                       >
                          <M icon="done_all" className="text-[16px]" /> Complete Mission
                       </button>
                       <button 
                         onClick={() => router.push(`/reports/${t.reportId}`)}
                         className="px-6 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-2xl hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all border border-blue-100 dark:border-blue-800/50 flex items-center justify-center"
                         title="View Incident Intelligence"
                       >
                          <M icon="visibility" />
                       </button>
                    </>
                  ) : (
                    <div className="w-full py-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 border border-emerald-100 dark:border-emerald-900/30 shadow-lg shadow-emerald-500/10">
                       <M icon="verified" className="text-lg" /> Mission Intelligence Archived
                    </div>
                  )}
               </div>
            </div>
           );
         }) : (
           <div className="col-span-full py-40 text-center bg-white dark:bg-slate-900 rounded-[4rem] border-4 border-dashed border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center gap-6">
              <div className="w-24 h-24 bg-blue-50 dark:bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center text-5xl shadow-inner animate-pulse">
                 <M icon="rocket_launch" />
              </div>
              <div className="space-y-2">
                 <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">Operations on Standby</h3>
                 <p className="text-slate-400 font-medium max-w-sm mx-auto uppercase text-[10px] tracking-[0.2em] leading-relaxed">Intelligence network scanned. No active missions detected in current tactical sector.</p>
              </div>
           </div>
         )}
      </div>
    </div>
  );
}

