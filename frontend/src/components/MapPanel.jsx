'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { AlertCircle, Navigation, Home } from 'lucide-react';

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const CircleMarker = dynamic(() => import('react-leaflet').then(m => m.CircleMarker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });

const MapPanel = ({ reports, volunteers, isCrisis }) => {
  return (
    <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden relative h-[600px]">
      <div className="absolute top-8 left-8 z-[1000] bg-slate-900 text-white px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl">
        <div className={`w-2 h-2 rounded-full ${isCrisis ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
        <span className="text-[10px] font-black uppercase tracking-widest">Tactical Ground Ops</span>
      </div>

      <div className="absolute top-24 right-8 z-[1000] space-y-3">
        {[
          { icon: AlertCircle, value: reports.filter(r => r.priority === 'Critical').length, label: 'Critical Zones', color: 'text-red-500' },
          { icon: Navigation, value: volunteers.filter(v => v.availability).length, label: 'Responders', color: 'text-blue-500' },
          { icon: Home, value: 5, label: 'Ops Bases', color: 'text-emerald-500' },
        ].map((item, idx) => (
          <motion.div 
            key={idx} 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-100 shadow-xl flex items-center gap-4 w-44"
          >
            <div className={`p-2 rounded-xl bg-slate-50 ${item.color}`}><item.icon size={16} /></div>
            <div>
              <p className="text-sm font-black text-slate-900 leading-none">{item.value}</p>
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">{item.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <MapContainer center={[22.3, 73.1]} zoom={12} zoomControl={false} style={{ height: '100%', width: '100%', zIndex: 10 }}>
        <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
        
        {/* Cases Markers */}
        {reports.map((r, idx) => (
          <CircleMarker 
            key={`report-${idx}`} 
            center={[r.latitude || 22.3, r.longitude || 73.1]} 
            radius={r.priority === 'Critical' ? 12 : 8} 
            pathOptions={{ 
              color: r.priority === 'Critical' ? '#EF4444' : r.priority === 'High' ? '#F97316' : '#3B82F6', 
              fillColor: r.priority === 'Critical' ? '#EF4444' : r.priority === 'High' ? '#F97316' : '#3B82F6', 
              fillOpacity: 0.6 
            }} 
          >
            <Popup>
              <div className="p-2 min-w-[120px]">
                <p className="text-[10px] font-black text-blue-600 uppercase mb-1">{r.case_id}</p>
                <p className="text-xs font-black uppercase text-slate-900">{r.category}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-1 italic">"{r.area}"</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {/* Volunteer Markers */}
        {volunteers.map((v, idx) => (
          <CircleMarker 
            key={`vol-${idx}`} 
            center={[v.latitude || 22.3, v.longitude || 73.1]} 
            radius={6} 
            pathOptions={{ color: '#10B981', fillColor: '#10B981', fillOpacity: 0.8 }} 
          >
            <Popup>
              <div className="p-2">
                <p className="text-xs font-black uppercase text-slate-900">{v.name}</p>
                <p className="text-[9px] font-bold text-emerald-600 uppercase">{v.skill}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      <div className="absolute bottom-8 right-8 z-[1000] bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-100 shadow-xl">
         <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-3">Ground Legend</p>
         <div className="space-y-2">
            <div className="flex items-center gap-2">
               <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
               <span className="text-[9px] font-black text-slate-700 uppercase">Critical Priority</span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
               <span className="text-[9px] font-black text-slate-700 uppercase">Active Case</span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
               <span className="text-[9px] font-black text-slate-700 uppercase">Available Unit</span>
            </div>
         </div>
      </div>
    </div>
  );
};

export default MapPanel;
