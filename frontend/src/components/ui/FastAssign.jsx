'use client';

import { useState, useEffect, useMemo } from 'react';
import { api } from '../../lib/api';
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function FastAssign({ report, onAssign }) {
  const { volunteers, assignVolunteer: contextAssign } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [assigningId, setAssigningId] = useState(null);

  // Simple matching logic for the demo
  const suggestions = useMemo(() => {
    if (!report) return [];
    return volunteers
      .filter(v => v.status === 'Available')
      .map(v => {
        let match_score = 70 + Math.random() * 25;
        let match_reason = `Nearby in ${v.location} with ${v.skill} expertise.`;
        if (v.skill === report.issue_type) {
           match_score = 90 + Math.random() * 10;
           match_reason = `Expert match for ${report.issue_type} with high proximity.`;
        }
        return {
          volunteer: v,
          match_score,
          match_reason,
          distance: Math.random() * 5
        };
      })
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, 3);
  }, [volunteers, report]);

  const handleAssign = async (v) => {
    setAssigningId(v.volunteer.id);
    try {
      contextAssign(report.id, v.volunteer.id);
      if (onAssign) onAssign();
    } catch (err) {
      console.error(err);
      toast.error("Assignment failed.");
    } finally {
      setAssigningId(null);
    }
  };

  if (loading) return (
    <div className="py-4 space-y-2">
      <div className="h-4 skeleton w-1/2 rounded" />
      <div className="h-12 skeleton w-full rounded-xl" />
      <div className="h-12 skeleton w-full rounded-xl" />
    </div>
  );

  return (
    <div className="mt-4 space-y-3 animate-fadeInUp">
      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
          <M icon="psychology" className="text-blue-500 text-sm" /> AI-Powered Smart Matches
        </h4>
        {suggestions.length > 0 && (
          <button 
            onClick={() => handleAssign(suggestions[0])}
            className="text-[9px] font-black text-blue-500 hover:text-blue-600 uppercase flex items-center gap-1 bg-blue-50 dark:bg-blue-500/10 px-2 py-1 rounded-md transition-all active:scale-95"
          >
            <M icon="bolt" className="text-xs" /> Auto-Assign Top
          </button>
        )}
      </div>

      <div className="space-y-2">
        {suggestions.length === 0 ? (
          <div className="p-4 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl">
             <M icon="person_off" className="text-2xl text-slate-300 mb-1" />
             <p className="text-[10px] font-bold text-slate-400">No available volunteers found nearby.</p>
          </div>
        ) : suggestions.map((v, i) => (
          <div key={v.volunteer.id} className="bg-white/50 dark:bg-black/20 border border-slate-100 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-3 group hover:border-blue-500/30 transition-all shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center font-bold text-xs shadow-sm">
                    {v.volunteer.name.split(' ').map(n=>n[0]).join('')}
                  </div>
                  <div className="absolute -top-1 -right-1 bg-gradient-to-tr from-emerald-500 to-emerald-400 text-white text-[8px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-sm">
                    {Math.round(v.match_score)}%
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    {v.volunteer.name}
                    {i === 0 && <span className="bg-blue-600 text-white text-[8px] px-1.5 py-0.5 rounded uppercase tracking-tighter">Best Match</span>}
                  </div>
                  <div className="flex items-center gap-x-2 text-[9px] text-slate-500 mt-0.5">
                    <span className="font-bold text-blue-600 dark:text-blue-400 uppercase tracking-tighter">{v.volunteer.skill}</span>
                    <span className="opacity-30">•</span>
                    <span className="flex items-center gap-0.5"><M icon="star" className="text-amber-500 !text-[10px]" /> {v.volunteer.rating.toFixed(1)}</span>
                    <span className="opacity-30">•</span>
                    <span className="flex items-center gap-0.5"><M icon="distance" className="text-[11px]" /> {v.volunteer.distance ? `${v.volunteer.distance.toFixed(1)}km` : 'Nearby'}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => handleAssign(v)}
                disabled={assigningId === v.volunteer.id}
                className="px-3 py-1.5 bg-slate-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-[9px] font-black transition-all active:scale-95 shadow-lg shadow-black/5"
              >
                {assigningId === v.volunteer.id ? '...' : 'ASSIGN'}
              </button>
            </div>
            
            {/* Reasoning Tag */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg flex items-start gap-2 border border-slate-100 dark:border-slate-800">
               <M icon="info" className="text-slate-400 text-base" />
               <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight italic">
                  &quot;{v.match_reason}&quot;
               </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
