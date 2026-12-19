'use client';

import { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import M from '../components/ui/MaterialIcon';
import toast from 'react-hot-toast';

function VolunteerCard({ v, onTrack, onProfile }) {
  const isAvailable = v.status === 'Available';
  
  return (
    <div className="glass-card p-8 flex flex-col h-full border border-slate-100 dark:border-slate-800 hover:shadow-2xl transition-all duration-500 group animate-fadeInUp">
      <div className="flex justify-between items-start mb-6">
        <div className="w-16 h-16 rounded-[1.5rem] bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-xl shadow-blue-500/10 group-hover:rotate-6 transition-transform">
          {v.name.charAt(0)}
        </div>
        <div className="flex flex-col items-end">
          <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${isAvailable ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'}`}>
            {v.status}
          </span>
          <div className="text-amber-500 text-xs font-black mt-2 flex items-center gap-1">⭐ {v.rating?.toFixed(1) || '5.0'}</div>
        </div>
      </div>

      <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">{v.name}</h3>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">{v.role || 'Responder'} • {v.area}</p>

      <div className="flex-1 space-y-4 mb-8">
        <div className="flex flex-wrap gap-2">
          {v.skill?.split(',').slice(0, 3).map(s => (
            <span key={s} className="px-3 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg text-[10px] font-bold text-slate-500 uppercase">{s.trim()}</span>
          ))}
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
           <div className="flex justify-between items-center mb-3">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Reliability</div>
              <div className="text-[9px] font-black text-emerald-500 uppercase">{v.reliability_score || 100}%</div>
           </div>
           <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${v.reliability_score || 100}%` }} />
           </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-auto">
        <button 
          onClick={() => onProfile(v)}
          className="py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg hover:opacity-90 transition-all"
        >
          Intelligence
        </button>
        <button 
          onClick={() => onTrack(v)}
          className="py-3.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all"
        >
          Live Track
        </button>
      </div>
    </div>
  );
}

export default function VolunteersPage() {
  const { volunteers, loading } = useAppContext();
  const [selectedV, setSelectedV] = useState(null);
  const [trackingV, setTrackingV] = useState(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search) return volunteers;
    const s = search.toLowerCase();
    return volunteers.filter(v => v.name.toLowerCase().includes(s) || v.area.toLowerCase().includes(s) || v.skill?.toLowerCase().includes(s));
  }, [volunteers, search]);

  if (loading) return <div className="p-20 text-center font-black text-slate-400 uppercase">Synchronizing Personnel Database...</div>;

  return (
    <div className="space-y-8 pb-12 animate-fadeIn">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Tactical Personnel</h1>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-1">Responder Registry & Tracking</p>
        </div>
        <div className="relative w-full md:w-96">
           <M icon="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
           <input 
             type="text" 
             placeholder="Search callsign or expertise..." 
             value={search}
             onChange={(e) => setSearch(e.target.value)}
             className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
           />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filtered.map((v, i) => (
          <VolunteerCard key={v.id} v={v} idx={i} onProfile={setSelectedV} onTrack={setTrackingV} />
        ))}
      </div>

      {/* Simplified Intelligence Drawer */}
      {selectedV && (
        <div className="fixed inset-0 z-[60] flex items-center justify-end" onClick={() => setSelectedV(null)}>
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
           <div className="relative h-full w-full max-w-lg bg-white dark:bg-slate-950 shadow-2xl p-10 animate-slideLeft border-l border-white/10" onClick={e => e.stopPropagation()}>
              <button onClick={() => setSelectedV(null)} className="absolute top-8 right-8 p-2 text-slate-400 hover:text-red-500"><M icon="close" /></button>
              
              <div className="flex items-center gap-6 mb-12">
                 <div className="w-20 h-20 rounded-[2rem] bg-blue-600 text-white flex items-center justify-center font-black text-3xl shadow-2xl">
                    {selectedV.name.charAt(0)}
                 </div>
                 <div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">{selectedV.name}</h2>
                    <div className="flex items-center gap-2 mt-1">
                       <span className="text-blue-500 text-[10px] font-black uppercase tracking-[0.2em]">{selectedV.role || 'Field Agent'}</span>
                       <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">• Verified</span>
                    </div>
                 </div>
              </div>

              <div className="space-y-8">
                 <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 border-b pb-2">Geospatial Intelligence</h4>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
                          <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Primary Sector</div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase">{selectedV.area}</div>
                       </div>
                       <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800">
                          <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Logistics</div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase">{selectedV.transport_type || 'Motorcycle'}</div>
                       </div>
                    </div>
                 </section>

                 <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 border-b pb-2">Operational Expertise</h4>
                    <div className="flex flex-wrap gap-2">
                       {selectedV.skill?.split(',').map(s => (
                         <span key={s} className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-100 dark:border-blue-900/30">
                           {s.trim()}
                         </span>
                       ))}
                    </div>
                 </section>

                 <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 border-b pb-2">Mission Track Record</h4>
                    <div className="grid grid-cols-3 gap-4">
                       <div className="text-center p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl">
                          <div className="text-2xl font-black text-slate-900 dark:text-white">{selectedV.completed_tasks || 0}</div>
                          <div className="text-[8px] font-black text-slate-400 uppercase">Missions</div>
                       </div>
                       <div className="text-center p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl">
                          <div className="text-2xl font-black text-emerald-500">100%</div>
                          <div className="text-[8px] font-black text-slate-400 uppercase">Success</div>
                       </div>
                       <div className="text-center p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl">
                          <div className="text-2xl font-black text-blue-500">4.9</div>
                          <div className="text-[8px] font-black text-slate-400 uppercase">Rating</div>
                       </div>
                    </div>
                 </section>
              </div>

              <div className="absolute bottom-10 left-10 right-10 flex gap-3">
                 <button className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20">Contact Agent</button>
                 <button className="w-16 py-4 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-500 hover:text-red-500 transition-colors"><M icon="block" /></button>
              </div>
           </div>
        </div>
      )}

      {/* Live Track Drawer */}
      {trackingV && (
        <div className="fixed inset-0 z-[60] flex items-center justify-end" onClick={() => setTrackingV(null)}>
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
           <div className="relative h-full w-full max-w-lg bg-white dark:bg-slate-950 shadow-2xl p-10 animate-slideLeft border-l border-white/10 flex flex-col" onClick={e => e.stopPropagation()}>
              <button onClick={() => setTrackingV(null)} className="absolute top-8 right-8 p-2 text-slate-400 hover:text-red-500"><M icon="close" /></button>
              
              <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-8 flex items-center gap-3">
                 <M icon="satellite_alt" className="text-blue-600" /> Live Signal: {trackingV.name}
              </h2>

              <div className="flex-1 space-y-10">
                 <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-[2.5rem] overflow-hidden relative border border-slate-200 dark:border-slate-700">
                    <MapContainer center={[trackingV.latitude || 22.31, trackingV.longitude || 73.11]} zoom={14} style={{ height: '100%', width: '100%' }}>
                       <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
                       <CircleMarker center={[trackingV.latitude || 22.31, trackingV.longitude || 73.11]} radius={10} pathOptions={{ color: '#10B981', fillColor: '#10B981', fillOpacity: 0.8 }} className="animate-pulse" />
                    </MapContainer>
                    <div className="absolute bottom-4 left-4 right-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl border border-white/20 text-center shadow-lg">
                       <div className="text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-widest">Active Zone: {trackingV.area}</div>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div className="flex justify-between items-end">
                       <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mission Progression</div>
                       <div className="text-xs font-black text-emerald-500 uppercase tracking-widest">In Transit</div>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                       <div className="h-full bg-emerald-500 animate-pulse" style={{ width: '65%' }} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm">
                          <div className="text-[9px] font-black text-slate-400 uppercase mb-1">ETA to Target</div>
                          <div className="text-lg font-black text-slate-900 dark:text-white">12m 40s</div>
                       </div>
                       <div className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm">
                          <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Battery / Comms</div>
                          <div className="text-lg font-black text-emerald-500">88% / High</div>
                       </div>
                    </div>
                 </div>
              </div>

              <button className="w-full h-16 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black rounded-2xl text-xs uppercase tracking-[0.2em] shadow-2xl">Broadcast Urgent Ping</button>
           </div>
        </div>
      )}
    </div>
  );
}
