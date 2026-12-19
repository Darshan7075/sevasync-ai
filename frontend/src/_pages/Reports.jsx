'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useAppContext } from '../context/AppContext';
import M from '../components/ui/MaterialIcon';
import toast from 'react-hot-toast';

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const CircleMarker = dynamic(() => import('react-leaflet').then(m => m.CircleMarker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });

const ISSUE_ICONS = { Medical: '🏥', Food: '🍚', Shelter: '🏠', Rescue: '🚁', Water: '💧', General: '📋' };

const URG_BADGE = {
  Critical: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  High: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
};

function ReportCard({ report, onSelect }) {
  const urgency = report.priority || 'Medium';
  const score = report.urgencyScore || 50;

  return (
    <div className="glass-card p-6 flex flex-col h-full border border-slate-100 dark:border-slate-800 hover:shadow-xl transition-all duration-300 animate-fadeInUp">
      <div className="flex justify-between items-start mb-4">
        <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-lg border ${URG_BADGE[urgency]}`}>
          {urgency}
        </span>
        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">#{report.case_id}</div>
      </div>

      <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-2 uppercase">{report.title}</h3>
      <p className="text-xs text-slate-500 font-bold mb-4 flex items-center gap-1.5">
        <M icon="location_on" className="text-blue-500 text-sm" /> {report.area}
      </p>

      <div className="flex-1 py-4 border-y border-slate-50 dark:border-slate-800 mb-4">
         <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-lg">{ISSUE_ICONS[report.category] || '📋'}</div>
            <div className="text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-widest">{report.category} Need</div>
         </div>
         <p className="text-xs text-slate-500 line-clamp-2 italic font-medium leading-relaxed">&quot;{report.description}&quot;</p>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-6">
        <div className="text-center p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <div className="text-[8px] font-black text-slate-400 uppercase">Impact</div>
          <div className="text-[11px] font-black text-slate-700 dark:text-slate-200">{report.affectedPeople}</div>
        </div>
        <div className="text-center p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <div className="text-[8px] font-black text-slate-400 uppercase">AI Score</div>
          <div className="text-[11px] font-black text-blue-600">{score}%</div>
        </div>
        <div className="text-center p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <div className="text-[8px] font-black text-slate-400 uppercase">Status</div>
          <div className="text-[9px] font-black text-slate-700 dark:text-slate-200 uppercase">{report.status}</div>
        </div>
      </div>

      <button 
        onClick={() => onSelect(report)}
        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-blue-500/10"
      >
        Tactical Details
      </button>
    </div>
  );
}

export default function ReportsPage() {
  const { reports, loading, volunteers, autoAssign } = useAppContext();
  const router = useRouter();
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filteredReports = useMemo(() => {
    let res = reports;
    if (filter !== 'All') {
       if (filter === 'Critical') res = res.filter(r => r.priority === 'Critical');
       else res = res.filter(r => r.status === filter);
    }
    if (search) {
      const s = search.toLowerCase();
      res = res.filter(r => 
        r.title?.toLowerCase().includes(s) || 
        r.area?.toLowerCase().includes(s) || 
        r.case_id?.toLowerCase().includes(s)
      );
    }
    return [...res].sort((a,b) => (b.urgencyScore || 0) - (a.urgencyScore || 0));
  }, [reports, filter, search]);

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      <div className="font-black text-slate-400 uppercase tracking-widest text-xs">Synchronizing Tactical Reports...</div>
    </div>
  );

  return (
    <div className="space-y-8 pb-12 animate-fadeIn">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Tactical Incidents</h1>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-1">Live Intelligence Feed</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
             <M icon="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
             <input 
               type="text" 
               placeholder="Search tactical code..." 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
             />
          </div>
          <div className="flex gap-2">
            {['All', 'Open', 'Critical'].map(f => (
              <button 
                key={f} 
                onClick={() => setFilter(f)}
                className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredReports.map((r) => (
          <ReportCard key={r.id} report={r} onSelect={(rpt) => router.push(`/reports/${rpt.id || rpt.case_id}`)} />
        ))}
        {filteredReports.length === 0 && (
          <div className="col-span-full py-20 text-center glass-card rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center gap-4">
             <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400">
                <M icon="search_off" className="text-3xl" />
             </div>
             <div className="space-y-1">
                <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-tight">No Tactical Hits</h3>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Adjust filters to broaden intelligence search</p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
