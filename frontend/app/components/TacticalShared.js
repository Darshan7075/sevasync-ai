'use client';

import { useAppContext } from '../context/AppContext';

export function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export function Badge({ children, variant = 'blue' }) {
  const styles = {
    red: 'bg-red-500 text-white',
    orange: 'bg-orange-500 text-white',
    yellow: 'bg-yellow-500 text-white',
    green: 'bg-emerald-500 text-white',
    blue: 'bg-blue-600 text-white',
    slate: 'bg-slate-500 text-white'
  };
  const severityMap = { Critical: 'red', High: 'orange', Medium: 'yellow', Low: 'green' };
  const statusMap = { Alert: 'red', Task: 'blue', 'In Progress': 'orange', Resolved: 'green' };
  
  const v = severityMap[children] || statusMap[children] || variant;
  
  return (
    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${styles[v]}`}>
      {children}
    </span>
  );
}

export function TacticalTopSummary() {
  const { stats, volunteers } = useAppContext();
  
  const items = [
    { label: 'Live System', value: 'Active', icon: 'sensors', color: 'text-emerald-500' },
    { label: 'Active Cases', value: stats.activeCases || 0, icon: 'assignment_late', color: 'text-blue-600' },
    { label: 'Critical Alerts', value: stats.criticalCases || 0, icon: 'emergency', color: 'text-red-600' },
    { label: 'Volunteers', value: `${volunteers.filter(v=>v.status==='Available').length}/${volunteers.length}`, icon: 'group', color: 'text-purple-600' },
    { label: 'Resources', value: stats.availableResources || 0, icon: 'inventory_2', color: 'text-orange-500' },
    { label: 'Avg Response', value: stats.avgResponseTime || '4.2m', icon: 'timer', color: 'text-slate-600' },
  ];

  return (
    <div className="flex items-center gap-2 mb-8 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-x-auto no-scrollbar">
      {items.map((it, idx) => (
        <div key={idx} className="flex items-center gap-3 px-6 py-3 border-r last:border-0 border-slate-100 dark:border-slate-800 shrink-0">
          <div className={`w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center ${it.color}`}>
            <M icon={it.icon} className="text-lg" />
          </div>
          <div>
            <div className="text-[14px] font-black text-slate-900 dark:text-white tabular-nums">{it.value}</div>
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{it.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CaseDetailDrawer() {
  const { selectedCaseId, closeCaseDetails, cases, volunteers, inventory, assignVolunteer, dispatchResource, resolveCase } = useAppContext();
  const c = cases.find(item => item.caseId === selectedCaseId);

  if (!selectedCaseId || !c) return null;

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] animate-fadeIn" onClick={closeCaseDetails} />
      <div className="fixed inset-y-0 right-0 w-full max-w-2xl bg-white dark:bg-slate-900 z-[101] shadow-2xl animate-fadeInRight flex flex-col">
        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-900 text-white rounded-bl-[3rem]">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">{c.caseId}</span>
              <Badge>{c.severity}</Badge>
              <Badge>{c.status}</Badge>
            </div>
            <h2 className="text-3xl font-black tracking-tighter uppercase">{c.title}</h2>
          </div>
          <button onClick={closeCaseDetails} className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
            <M icon="close" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
          {/* AI Panel */}
          <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-blue-600/20">
            <div className="flex items-center gap-3 mb-4 text-blue-100">
              <M icon="psychology" className="text-2xl" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em]">AI Strategic Intelligence</span>
            </div>
            <p className="text-lg font-bold italic leading-snug mb-6 border-l-4 border-white/30 pl-6">&quot;{c.aiRecommendation}&quot;</p>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-70">Category: {c.category}</div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <InfoBox label="Location" value={c.location} icon="location_on" />
            <InfoBox label="Affected" value={`${c.affectedPeople} People`} icon="groups" />
            <InfoBox label="Assigned" value={c.assignedVolunteer || 'Unassigned'} icon="person" />
            <InfoBox label="Reported" value={new Date(c.createdAt).toLocaleTimeString()} icon="schedule" />
          </div>

          <div className="space-y-4">
            <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400">Tactical Progress</h3>
            <div className="relative pt-1">
               <div className="flex mb-2 items-center justify-between">
                  <div>
                    <span className="text-xs font-black inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                      Workflow Sync
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black inline-block text-blue-600 uppercase">
                      {c.status === 'Resolved' ? '100%' : c.status === 'In Progress' ? '75%' : c.status === 'Task' ? '40%' : '15%'}
                    </span>
                  </div>
               </div>
               <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-blue-100">
                  <div style={{ width: c.status === 'Resolved' ? '100%' : c.status === 'In Progress' ? '75%' : c.status === 'Task' ? '40%' : '15%' }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-blue-600 transition-all duration-1000"></div>
               </div>
            </div>
          </div>

          {/* Action Area */}
          <div className="space-y-6 pt-6 border-t border-slate-100 dark:border-slate-800">
             {c.status === 'Alert' && (
                <div className="space-y-4">
                   <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400">Assign Best Match</h3>
                   <div className="flex flex-wrap gap-2">
                      {volunteers.filter(v=>v.status==='Available').slice(0, 3).map(v => (
                         <button key={v.id} onClick={() => assignVolunteer(c.caseId, v.id)} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-blue-600 hover:text-white transition-all group">
                            <div className="w-8 h-8 rounded-full bg-blue-100 group-hover:bg-white/20 text-blue-600 group-hover:text-white flex items-center justify-center font-black text-xs">{v.name.charAt(0)}</div>
                            <div className="text-left">
                               <div className="text-[10px] font-black uppercase">{v.name}</div>
                               <div className="text-[8px] font-bold opacity-60 uppercase">{v.skill} • {v.rating}★</div>
                            </div>
                         </button>
                      ))}
                   </div>
                </div>
             )}

             {c.status === 'Task' && (
                <div className="space-y-4">
                   <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400">Dispatch Required Resources</h3>
                   <div className="grid grid-cols-2 gap-3">
                      {inventory.filter(i => c.resourcesNeeded?.includes(i.name) || i.category === c.category.split(' ')[0]).map(res => (
                         <button key={res.id} onClick={() => dispatchResource(c.caseId, res.id, 100)} className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-blue-600 transition-all text-left">
                            <div className="text-[10px] font-black uppercase text-slate-400 mb-1">{res.name}</div>
                            <div className="text-sm font-black uppercase">{res.available} {res.unit} In Stock</div>
                            <div className="mt-2 text-[9px] font-black text-blue-600 uppercase tracking-widest">Click to Dispatch 100</div>
                         </button>
                      ))}
                   </div>
                </div>
             )}

             {c.status === 'In Progress' && (
                <button onClick={() => resolveCase(c.caseId)} className="w-full h-16 bg-emerald-600 text-white rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-emerald-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3">
                   <M icon="check_circle" className="text-2xl" /> Resolve Case and Close Alert
                </button>
             )}

             {c.status === 'Resolved' && (
                <div className="p-8 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-[2.5rem] flex flex-col items-center gap-4 text-center">
                   <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center text-3xl"><M icon="verified" /></div>
                   <div>
                      <h4 className="text-xl font-black text-emerald-600 uppercase">Case Resolved</h4>
                      <p className="text-xs font-medium text-emerald-700/60 uppercase tracking-widest mt-1">Closed on {new Date(c.updatedAt).toLocaleDateString()}</p>
                   </div>
                </div>
             )}
          </div>
        </div>
      </div>
    </>
  );
}

function InfoBox({ label, value, icon }) {
  return (
    <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800 flex items-center gap-4">
      <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center text-blue-600 shadow-sm">
        <M icon={icon} />
      </div>
      <div>
        <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">{label}</div>
        <div className="text-sm font-black text-slate-900 dark:text-white uppercase truncate max-w-[150px]">{value}</div>
      </div>
    </div>
  );
}
