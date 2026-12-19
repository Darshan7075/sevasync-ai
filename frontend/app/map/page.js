'use client';

import React, { useState, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useAppContext } from '../context/AppContext';
import M from '../components/ui/MaterialIcon';

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const CircleMarker = dynamic(() => import('react-leaflet').then(m => m.CircleMarker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });

const CAT_COLORS = {
  Medical: '#EF4444',
  Food: '#F59E0B',
  Water: '#3B82F6',
  Shelter: '#8B5CF6',
  Rescue: '#EF4444',
  General: '#22C55E'
};

export default function MapViewPage() {
  const { reports, volunteers, tasks, loading } = useAppContext();
  const [filter, setFilter] = useState('All');
  const [showResponders, setShowResponders] = useState(true);
  const [client, setClient] = useState(false);

  useEffect(() => { setClient(true); }, []);

  const filteredReports = useMemo(() => {
    if (filter === 'All') return reports;
    return reports.filter(r => r.category === filter || r.priority === filter);
  }, [reports, filter]);

  if (loading) return <div className="p-20 text-center font-black text-slate-400">Loading Geospatial Data...</div>;

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col gap-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Tactical Command Map</h1>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-1">Real-time Geospatial Intelligence</p>
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto">
           {['All', 'Medical', 'Food', 'Water', 'Shelter', 'Critical'].map(f => (
             <button 
               key={f} 
               onClick={() => setFilter(f)}
               className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${filter === f ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-100 dark:border-slate-800'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      <div className="flex-1 glass-card rounded-[2.5rem] overflow-hidden relative border border-slate-100 shadow-xl">
        {client && (
          <MapContainer center={[22.3, 73.1]} zoom={11} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
            
            {/* Reports */}
            {filteredReports.map(r => (
              <CircleMarker 
                key={r.id} 
                center={[r.latitude || 22.3, r.longitude || 73.1]} 
                radius={r.priority === 'Critical' ? 18 : 10}
                pathOptions={{ 
                  color: CAT_COLORS[r.category] || '#3B82F6', 
                  fillColor: CAT_COLORS[r.category] || '#3B82F6', 
                  fillOpacity: 0.7,
                  weight: 3
                }}
              >
                <Popup>
                  <div className="p-3 min-w-[180px]">
                     <div className="text-[9px] font-black text-slate-400 uppercase mb-1">{r.case_id}</div>
                     <div className="text-sm font-black text-slate-900 mb-1">{r.title}</div>
                     <div className="text-xs text-slate-600 mb-3">{r.area}</div>
                     <div className="flex gap-2">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${r.priority === 'Critical' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                          {r.priority}
                        </span>
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-[8px] font-black uppercase text-slate-500">
                          {r.status}
                        </span>
                     </div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

            {/* Responders */}
            {showResponders && volunteers.map(v => (
              <CircleMarker 
                key={v.id} 
                center={[v.latitude || 22.31, v.longitude || 73.11]} 
                radius={6}
                pathOptions={{ 
                  color: '#10B981', 
                  fillColor: '#10B981', 
                  fillOpacity: 0.9,
                  weight: 1
                }}
              >
                <Popup>
                   <div className="p-2">
                      <div className="text-xs font-black text-slate-900">{v.name}</div>
                      <div className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest">{v.status} • {v.role}</div>
                   </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        )}

        {/* Map Control Overlays */}
        <div className="absolute top-6 left-6 z-[1000] flex flex-col gap-3">
           <button 
             onClick={() => setShowResponders(!showResponders)}
             className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl transition-all ${showResponders ? 'bg-emerald-600 text-white' : 'bg-white text-slate-400'}`}
           >
              <M icon="diversity_3" />
           </button>
           <button 
             className="w-12 h-12 rounded-2xl bg-white text-slate-400 flex items-center justify-center shadow-xl hover:text-blue-600"
           >
              <M icon="my_location" />
           </button>
        </div>

        <div className="absolute bottom-10 right-10 z-[1000] glass-card p-6 bg-white/90 backdrop-blur-xl border border-slate-200 shadow-2xl rounded-[2rem] w-64 hidden lg:block">
           <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.2em] mb-4 border-b pb-2">Geospatial Stats</h4>
           <div className="space-y-4">
              <div className="flex justify-between items-center">
                 <span className="text-[10px] font-bold text-slate-500 uppercase">Visible Incidents</span>
                 <span className="text-sm font-black text-slate-900">{filteredReports.length}</span>
              </div>
              <div className="flex justify-between items-center">
                 <span className="text-[10px] font-bold text-slate-500 uppercase">Active Responders</span>
                 <span className="text-sm font-black text-emerald-600">{volunteers.filter(v => v.status === 'On Task').length}</span>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100">
                 <div className="text-[9px] font-bold text-slate-400 leading-relaxed italic">
                   AI-driven hotspot clusters identified in {reports[0]?.area.split(',')[0] || 'Central Area'}. Recommend preemptive dispatch.
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
