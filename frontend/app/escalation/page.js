'use client';

import { useState } from 'react';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const MOCK_ESCALATIONS = [
  { id: 'ESC-401', caseId: 'R-4421', title: 'Medical - Heart Attack', status: 'Unassigned', waitingSince: '8 mins', reason: 'High urgency, but no medical volunteers available in Sector 4.', priority: 'Critical' },
  { id: 'ESC-402', caseId: 'R-4382', title: 'Food Shortage - Block G', status: 'Delayed', waitingSince: '22 mins', reason: 'Assigned volunteer Rahul is stuck in traffic for > 20 mins.', priority: 'High' },
  { id: 'ESC-403', caseId: 'R-4410', title: 'Rescue - Flooding', status: 'In Review', waitingSince: '1.2h', reason: 'Multiple reports from same location - possible flash flood.', priority: 'High' },
];

export default function EscalationPanel() {
  const [escalations, setEscalations] = useState(MOCK_ESCALATIONS);

  const resolve = (id) => {
    setEscalations(escalations.filter(e => e.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fadeInUp">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Admin Escalation Panel</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manual override and priority resource allocation</p>
        </div>
        <div className="flex items-center gap-2">
           <button className="btn-primary bg-indigo-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg shadow-indigo-500/20 flex items-center gap-2">
             <M icon="auto_fix_high" /> AI Recommendation
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          {escalations.map((esc, i) => (
            <div key={esc.id} className="glass-card p-5 border-l-4 border-indigo-500 animate-fadeInUp" style={{ animationDelay: `${i * 0.1}s` }}>
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md tracking-wider">{esc.id}</span>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider ${esc.priority === 'Critical' ? 'text-red-600 bg-red-50 dark:bg-red-500/10' : 'text-orange-600 bg-orange-50 dark:bg-orange-500/10'}`}>{esc.priority}</span>
                    <span className="text-xs text-slate-400">Waiting {esc.waitingSince}</span>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-white">Case {esc.caseId}: {esc.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-start gap-1.5">
                      <M icon="error" className="text-red-500 mt-0.5" />
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Reason:</span> {esc.reason}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                        <M icon="person_search" className="text-base" />
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Assigned To</div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">{esc.status === 'Unassigned' ? 'Searching...' : 'Rahul Sharma'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                        <M icon="location_on" className="text-base" />
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Current Location</div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Sector 4, Noida</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-6">
                  <button onClick={() => resolve(esc.id)} className="flex-1 md:flex-none px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/10">
                    Quick Reassign
                  </button>
                  <button className="flex-1 md:flex-none px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all">
                    Dispatch Backup
                  </button>
                  <button className="flex-1 md:flex-none px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all">
                    Notify Stakeholders
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <div className="glass-card p-5">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <M icon="hub" className="text-indigo-500" /> Resource Control
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-400 mb-1">
                  <span>UNASSIGNED CASES</span>
                  <span className="text-red-500">14</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-red-500" style={{ width: '65%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-400 mb-1">
                  <span>SLA COMPLIANCE</span>
                  <span className="text-emerald-500">92%</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: '92%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-400 mb-1">
                  <span>VOLUNTEER RELIANCE</span>
                  <span className="text-blue-500">84%</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: '84%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card p-5 bg-gradient-to-br from-indigo-500 to-blue-600 text-white border-none shadow-xl shadow-indigo-500/20">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2 uppercase tracking-wider">
               <M icon="psychology" className="text-lg" /> AI Dispatch Bot
            </h3>
            <p className="text-xs text-white/80 leading-relaxed mb-4">
              I have identified 3 available volunteers from &quot;HelpHand NGO&quot; who are currently closer to Sector 4 than the assigned team.
            </p>
            <button className="w-full py-2.5 bg-white text-indigo-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all shadow-lg">
              Approve Mass Reassign
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
