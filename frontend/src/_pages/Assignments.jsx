'use client';

import { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import M from '../components/ui/MaterialIcon';
import toast from 'react-hot-toast';

function MissionCard({ task, onComplete, onUpdateStatus }) {
  const urgency = task.priority || 'Medium';
  const progress = task.progress || 0;
  
  const URG_CLASSES = {
    Critical: 'text-red-600 bg-red-50 dark:bg-red-500/10 border-red-200',
    High: 'text-orange-600 bg-orange-50 dark:bg-orange-500/10 border-orange-200',
    Medium: 'text-blue-600 bg-blue-50 dark:bg-blue-500/10 border-blue-200',
    Low: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200'
  };

  return (
    <div className="glass-card p-8 flex flex-col h-full border border-slate-100 dark:border-slate-800 hover:shadow-2xl transition-all duration-500 group animate-fadeInUp">
      <div className="flex justify-between items-start mb-6">
        <div className="flex flex-col gap-1">
           <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Code: #{task.case_id}</span>
           <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-none group-hover:text-blue-600 transition-colors">{task.title}</h3>
        </div>
        <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${URG_CLASSES[urgency]}`}>
           {urgency}
        </span>
      </div>

      <div className="space-y-4 mb-8">
        <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
           <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 shadow-sm">
              <M icon="account_circle" />
           </div>
           <div>
              <div className="text-[9px] font-black text-slate-400 uppercase">Assigned Responder</div>
              <div className="text-xs font-black text-slate-800 dark:text-white uppercase">{task.volunteer_name || 'Dispatch Pending'}</div>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
           <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Logistics / ETA</div>
              <div className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-1.5">
                 <M icon="schedule" className="text-blue-500 text-sm" /> {task.eta_minutes || 15} MINS
              </div>
           </div>
           <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Impact Radius</div>
              <div className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-1.5">
                 <M icon="groups" className="text-emerald-500 text-sm" /> {task.affectedPeople || 20} STAFF
              </div>
           </div>
        </div>
      </div>

      <div className="space-y-3 mb-8">
        <div className="flex justify-between items-end">
           <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mission Progress</div>
           <div className="text-xs font-black text-blue-600">{progress}%</div>
        </div>
        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-100 dark:border-slate-800">
           <div className="h-full bg-blue-600 transition-all duration-1000 shadow-lg shadow-blue-500/30" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="flex gap-2 mt-auto">
        {task.status === 'Assigned' && (
          <button 
            onClick={() => onUpdateStatus(task.id, 'In Progress')}
            className="flex-1 py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-orange-500/20 active:scale-95 transition-all"
          >
            Acknowledge & Start
          </button>
        )}
        {task.status === 'In Progress' && (
          <button 
            onClick={() => onComplete(task.id)}
            className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-500/20 active:scale-95 transition-all"
          >
            Finalize Mission ✓
          </button>
        )}
        {task.status === 'Completed' && (
          <div className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest text-center">
             Operational Success ✓
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssignmentsPage() {
  const { tasks, loading, completeTask, updateTask } = useAppContext();
  const [filter, setFilter] = useState('All');

  const filtered = useMemo(() => {
    if (filter === 'All') return tasks;
    return tasks.filter(t => t.status === filter);
  }, [tasks, filter]);

  if (loading) return <div className="p-20 text-center font-black text-slate-400 uppercase tracking-widest">Syncing Operational Taskboard...</div>;

  return (
    <div className="space-y-8 pb-12 animate-fadeIn">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Tactical Missions</h1>
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-1">Operational Task Deployment</p>
        </div>
        <div className="flex gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm">
           {['All', 'In Progress', 'Completed'].map(f => (
             <button 
               key={f} 
               onClick={() => setFilter(f)}
               className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map(t => (
          <MissionCard 
            key={t.id} 
            task={t} 
            onComplete={completeTask} 
            onUpdateStatus={(id, status) => updateTask(id, { status, progress: status === 'In Progress' ? 50 : 0 })} 
          />
        ))}
        {filtered.length === 0 && (
           <div className="col-span-full py-32 text-center glass-card border-2 border-dashed border-slate-200 dark:border-slate-800">
              <M icon="task_alt" className="text-6xl text-slate-200 dark:text-slate-700 mb-6" />
              <div className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-tight">No Active Missions</div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Assign reports to start tactical operations.</p>
           </div>
        )}
      </div>
    </div>
  );
}
