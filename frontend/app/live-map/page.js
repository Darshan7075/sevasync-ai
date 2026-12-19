'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { api } from '../lib/api';
import { useAppContext } from '../context/AppContext';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(m => m.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });
const Circle = dynamic(() => import('react-leaflet').then(m => m.Circle), { ssr: false });

export default function LiveMapPage() {
  const { volunteers: contextVolunteers, loading: contextLoading } = useAppContext();
  const [client, setClient] = useState(false);
  const [volunteers, setVolunteers] = useState([]);

  useEffect(() => {
    setClient(true);
  }, []);

  useEffect(() => {
    if (contextVolunteers.length > 0) {
       // Enrich with ETA and display task for the map view
       setVolunteers(contextVolunteers.map(v => ({
         ...v,
         id: v.id,
         lat: v.latitude,
         lng: v.longitude,
         task: v.status === 'On Task' ? 'Emergency Mission' : 'Ready for Deployment',
         eta: v.status === 'On Task' ? '8m' : '-'
       })));
    }
  }, [contextVolunteers]);

  useEffect(() => {
    // Simulate live movement for active volunteers
    const interval = setInterval(() => {
      setVolunteers(prev => prev.map(v => {
        if (v.status === 'On Task') {
          return { ...v, lat: v.lat + 0.0001, lng: v.lng + 0.0001 };
        }
        return v;
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Volunteer Live Tracking</h1>
          <p className="text-sm text-slate-500">Real-time status of all field personnel</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-200 flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            Live Feed Active
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* Live Map */}
        <div className="flex-1 glass-card overflow-hidden relative">
          {client ? (
            <MapContainer center={[28.5355, 77.3910]} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution='&copy; CARTO' />
              {volunteers.map(v => (
                <div key={v.id}>
                  <Circle center={[v.lat, v.lng]} radius={200} pathOptions={{ color: v.status === 'On Task' ? '#3b82f6' : '#94a3b8', fillOpacity: 0.1 }} />
                  <Marker position={[v.lat, v.lng]}>
                    <Popup>
                      <div className="p-1">
                        <div className="font-bold">{v.name}</div>
                        <div className="text-xs text-slate-500">{v.status} • {v.task}</div>
                      </div>
                    </Popup>
                  </Marker>
                </div>
              ))}
            </MapContainer>
          ) : (
            <div className="h-full w-full skeleton" />
          )}
          
          {/* Legend Overlay */}
          <div className="absolute bottom-6 right-6 z-[1000] glass-card p-3 space-y-2 text-[10px] font-bold uppercase tracking-widest bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
             <div className="flex items-center gap-2 text-blue-500"><span className="w-2 h-2 bg-blue-500 rounded-full" /> On Task</div>
             <div className="flex items-center gap-2 text-slate-400"><span className="w-2 h-2 bg-slate-400 rounded-full" /> Available</div>
          </div>
        </div>

        {/* Live Status Sidebar */}
        <div className="w-full lg:w-96 glass-card overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <M icon="radar" className="text-blue-500" /> Dispatch Radar
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {volunteers.map(v => (
              <div key={v.id} className="p-4 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{v.name}</h4>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${v.status === 'On Task' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-500'}`}>
                      {v.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">ETA</div>
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">{v.eta}</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-50 dark:border-slate-700/50">
                  <div className="w-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700" />
                  <span className="text-[11px] font-medium text-slate-500">Currently handling: </span>
                  <span className="text-[11px] font-bold text-blue-500">{v.task}</span>
                  <button className="ml-auto text-[11px] font-bold text-slate-400 hover:text-blue-500">TRACK</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
