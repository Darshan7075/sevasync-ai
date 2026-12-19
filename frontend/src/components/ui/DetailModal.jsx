'use client';

import { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { api } from '../../lib/api';
import { calculateUrgency, generateActionPlan } from '../../lib/ai_engine';
import FastAssign from './FastAssign';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const ISSUE_ICONS = { water: '💧', food: '🍚', health: '🏥', education: '📚', shelter: '🏠', sanitation: '🚿', electricity: '⚡', transport: '🚗', clothing: '👕', safety: '🛡️', other: '📋' };

const urgBadge = (u) => {
  if (u === 'Critical') return 'bg-red-600 text-white border-red-700 shadow-sm';
  if (u === 'High') return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20';
  if (u === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
  return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
};

const statusBadge = (s) => {
  if (s === 'Completed' || s === 'Resolved') return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20';
  if (s === 'Assigned' || s === 'In-Progress' || s === 'Resources Dispatched') return 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 border-blue-200 dark:border-blue-500/20';
  return 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/20';
};

export default function DetailModal({ report, onClose }) {
  const { assignVolunteer: contextAssign, loading: contextLoading } = useAppContext();
  const [activeTab, setActiveTab] = useState('overview');
  const [aiRecommendations, setAiRecommendations] = useState([]);
  const [recsLoading, setRecsLoading] = useState(false);

  const fetchRecommendations = async () => {
    if (!report) return;
    setRecsLoading(true);
    try {
      const data = await api.postResourceRecommendation(report);
      setAiRecommendations(data || []);
    } catch (err) {
      console.error("Failed to fetch recommendations:", err);
    } finally {
      setRecsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [report]);

  if (!report) return null;

  // AI Insights (Static fallback/logic for other parts)
  const aiRes = calculateUrgency(report);
  const actionPlan = generateActionPlan(report);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-white/10 animate-scaleIn" onClick={e => e.stopPropagation()}>
        
        {/* Header Section */}
        <div className="p-8 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 relative">
          <button onClick={onClose} className="absolute top-8 right-8 p-3 rounded-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-400 hover:text-red-500 transition-all shadow-sm">
            <M icon="close" className="text-xl" />
          </button>
          
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-white dark:bg-slate-900 rounded-3xl flex items-center justify-center text-4xl shadow-xl border border-slate-100 dark:border-slate-800">
              {ISSUE_ICONS[report.issue_type?.toLowerCase()] || '📋'}
            </div>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">{report.case_id || 'MISSION UNIT'}</span>
                <span className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${urgBadge(report.urgency)}`}>
                  {report.urgency || 'Normal'}
                </span>
                <span className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${statusBadge(report.status)}`}>
                  {report.status || 'Pending'}
                </span>
              </div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight">
                {report.area || 'Unknown Sector'}
              </h2>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 uppercase tracking-wider">
                <M icon="location_on" className="text-blue-500 text-sm" /> {report.city || 'Vadodara'} • {report.zone || 'Central Zone'}
              </p>
            </div>
          </div>
          
          {/* Tabs */}
          <div className="flex gap-10 mt-10">
            {['overview', 'ai intelligence', 'deployment'].map(tab => (
              <button 
                key={tab} 
                onClick={() => setActiveTab(tab)}
                className={`pb-4 text-[10px] font-black uppercase tracking-widest transition-all relative ${activeTab === tab ? 'text-blue-600' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
              >
                {tab}
                {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.4)]" />}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar bg-white dark:bg-slate-900">
          {activeTab === 'overview' && (
            <div className="space-y-12 animate-fadeIn">
              <section>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <M icon="description" className="text-blue-500 text-sm" /> Situation Report
                </div>
                <div className="p-8 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-800">
                  <p className="text-xl text-slate-800 dark:text-slate-200 font-medium italic leading-relaxed">
                    &quot;{report.description || 'No detailed description available for this case.'}&quot;
                  </p>
                </div>
              </section>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {[
                  { label: 'Issue Category', value: report.issue_type, icon: 'category' },
                  { label: 'People Impacted', value: `${report.people_affected || 0} souls`, icon: 'groups' },
                  { label: 'Report Source', value: report.source_type || 'Direct', icon: 'hub' },
                  { label: 'Reported At', value: report.timestamp ? new Date(report.timestamp).toLocaleTimeString() : 'N/A', icon: 'schedule' },
                ].map((stat, i) => (
                  <div key={i} className="space-y-1">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <M icon={stat.icon} className="text-xs" /> {stat.label}
                    </div>
                    <div className="text-sm font-black text-slate-900 dark:text-white capitalize">{stat.value}</div>
                  </div>
                ))}
              </div>

              <section>
                <div className="flex items-center justify-between mb-6">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <M icon="inventory" className="text-amber-500 text-sm" /> AI Resource Recommendation
                  </div>
                  <button 
                    onClick={fetchRecommendations}
                    disabled={recsLoading}
                    className="flex items-center gap-2 text-[9px] font-black text-blue-600 uppercase tracking-widest hover:underline disabled:opacity-50"
                  >
                    <M icon="refresh" className={recsLoading ? 'animate-spin' : ''} /> Recalculate
                  </button>
                </div>

                {recsLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {[1, 2].map(i => (
                       <div key={i} className="h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                     ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {aiRecommendations.map((r, i) => (
                      <div key={i} className="flex items-center gap-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group hover:border-blue-500/30 transition-all">
                        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 transition-transform group-hover:scale-110">
                          <M icon={
                            r.name.toLowerCase().includes('food') ? 'fastfood' : 
                            r.name.toLowerCase().includes('aid') || r.name.toLowerCase().includes('med') ? 'medication' : 
                            r.name.toLowerCase().includes('water') ? 'water_drop' : 'local_shipping'
                          } className="text-2xl" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-black text-slate-900 dark:text-white">{r.name}</span>
                            <span className={`text-[8px] font-black px-2 py-0.5 rounded-full ${r.priority === 'Critical' || r.priority === 'High' ? 'bg-red-600 text-white' : r.priority === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {r.priority}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <div className="text-[10px] font-bold text-slate-400">Required: <span className="text-slate-800 dark:text-slate-200">{r.quantity} Units</span></div>
                            {r.reason && <div className="text-[9px] text-slate-400 italic">Target: Demand Cluster</div>}
                          </div>
                        </div>
                      </div>
                    ))}
                    {aiRecommendations.length === 0 && (
                      <div className="col-span-full py-10 text-center bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                         <M icon="inventory_2" className="text-3xl text-slate-300 mb-2" />
                         <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No Recommendations Available</p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'ai intelligence' && (
            <div className="space-y-10 animate-fadeInUp">
              <section className="bg-slate-900 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:opacity-10 transition-opacity"><M icon="psychology" className="text-[10rem]" /></div>
                <div className="flex items-start gap-8 relative z-10">
                  <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/20">
                    <M icon="bolt" className="text-3xl" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4">Autonomous Risk Breakdown</h3>
                    <p className="text-2xl font-medium text-blue-50 leading-relaxed italic mb-8">
                      &quot;{aiRes.reasoning}&quot;
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {aiRes.breakdown.map((b, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/5 border border-white/10 p-4 rounded-2xl transition-all hover:bg-white/10">
                          <div className="w-6 h-6 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400">
                            <M icon="check_circle" className="text-xs" />
                          </div>
                          <span className="text-[11px] font-black text-slate-300 uppercase tracking-wide">{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <M icon="route" className="text-emerald-500 text-sm" /> Tactical Mission Roadmap
                </div>
                <div className="space-y-4">
                  {actionPlan.steps.map((step, i) => (
                    <div key={i} className="flex gap-6 relative">
                      {i < actionPlan.steps.length - 1 && <div className="absolute top-8 left-3.5 bottom-0 w-0.5 bg-slate-100 dark:bg-slate-800" />}
                      <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-xs z-10 shadow-lg shadow-emerald-500/20">
                        {i + 1}
                      </div>
                      <div className="pb-8">
                        <div className="text-sm font-black text-slate-800 dark:text-white tracking-tight">{step}</div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Pending Implementation</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'deployment' && (
            <div className="animate-fadeInUp">
               <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8 flex items-center gap-2">
                  <M icon="hail" className="text-blue-500 text-sm" /> Volunteer Mobilization
                </div>
                
                {report.status === 'Open' ? (
                  <div className="max-w-xl mx-auto bg-slate-50 dark:bg-slate-800/30 p-8 rounded-[3rem] border border-slate-100 dark:border-slate-800">
                    <FastAssign report={report} onAssign={onClose} />
                  </div>
                ) : (
                  <div className="p-10 text-center bg-blue-50 dark:bg-blue-500/10 rounded-[3rem] border border-blue-100 dark:border-blue-500/20">
                     <M icon="verified_user" className="text-5xl text-blue-500 mb-4" />
                     <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Responders Deployed</h3>
                     <p className="text-sm font-medium text-slate-500 max-w-sm mx-auto">This mission is currently active. Tactical teams have been dispatched to the coordinates provided.</p>
                     <div className="mt-10 flex flex-col items-center gap-4">
                        <div className="flex -space-x-4">
                          {[1,2,3].map(i => (
                            <div key={i} className="w-12 h-12 rounded-full border-4 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-black text-xs text-slate-400">V{i}</div>
                          ))}
                        </div>
                        <button className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] hover:underline">Track Teams Live</button>
                     </div>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-8 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-between items-center">
          <div className="flex items-center gap-4">
             <div className="text-center">
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">AI Urgency</div>
                <div className="text-lg font-black text-blue-600">{aiRes.score}%</div>
             </div>
             <div className="w-[1px] h-8 bg-slate-200 dark:bg-slate-700 mx-2" />
             <div className="text-center">
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Mission ETA</div>
                <div className="text-lg font-black text-slate-700 dark:text-white">{actionPlan.estimated_time}</div>
             </div>
          </div>
          
          <div className="flex gap-4">
            <button className="px-8 py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/10">
               Generate Comms
            </button>
            <button onClick={onClose} className="px-8 py-4 bg-white dark:bg-slate-800 text-slate-400 font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] border border-slate-100 dark:border-slate-800 transition-all hover:bg-red-50 hover:text-red-500">
               Close Panel
            </button>
          </div>
        </div>
      </div>
      
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.1); }
      `}</style>
    </div>
  );
}
