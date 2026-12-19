'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { api } from '../lib/api';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(m => m.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });
const Polyline = dynamic(() => import('react-leaflet').then(m => m.Polyline), { ssr: false });

const TASK_STATUS_STYLES = {
  assigned: { color: 'bg-blue-500', icon: 'assignment', text: 'Assigned' },
  'on the way': { color: 'bg-orange-500', icon: 'directions_run', text: 'On the Way' },
  arrived: { color: 'bg-emerald-500', icon: 'location_on', text: 'Arrived' },
  'in progress': { color: 'bg-purple-500', icon: 'pending', text: 'In Progress' },
  completed: { color: 'bg-green-600', icon: 'check_circle', text: 'Completed' },
  delayed: { color: 'bg-red-500', icon: 'schedule', text: 'Delayed' },
};

export default function VolunteerNavigationPage() {
  const [client, setClient] = useState(false);
  const [status, setStatus] = useState('on the way');
  const [eta, setEta] = useState('12 mins');
  const [distance, setDistance] = useState('2.4 km');
  
  // Mock coordinates for route
  const volunteerLoc = [28.5355, 77.3910]; // Sector 4, Noida
  const destinationLoc = [28.5450, 77.4050]; // Target location
  const routePoints = [
    [28.5355, 77.3910],
    [28.5380, 77.3950],
    [28.5410, 77.4000],
    [28.5450, 77.4050],
  ];

  useEffect(() => {
    setClient(true);
  }, []);

  const task = {
    id: 'R-4421',
    priority: 'Critical',
    issue: 'Medical Emergency',
    address: 'Block C, Sector 62, Noida, UP - 201301',
    contact: 'John Doe (+91 98765 43210)',
    notes: 'Patient has history of asthma. Carry oxygen kit.',
    instructions: 'Ring doorbell twice. Carry trauma bag.'
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] animate-fadeIn">
      {/* Task Header */}
      <div className="glass-card mb-4 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl ${TASK_STATUS_STYLES[status].color} flex items-center justify-center text-white shadow-lg`}>
            <M icon={TASK_STATUS_STYLES[status].icon} className="text-2xl" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Task {task.id}</h2>
              <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider">{task.priority}</span>
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              {status === 'on the way' ? `Arriving in ${eta} (${distance})` : `Status: ${TASK_STATUS_STYLES[status].text}`}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="p-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors">
            <M icon="call" />
          </button>
          <button className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 transition-colors">
            <M icon="share" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* Main Map Area */}
        <div className="flex-1 glass-card relative overflow-hidden min-h-[400px]">
          {client ? (
            <MapContainer center={volunteerLoc} zoom={14} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" attribution='&copy; CARTO' />
              <Polyline positions={routePoints} color="#3b82f6" weight={5} opacity={0.7} dashArray="10, 10" />
              
              {/* Volunteer Marker */}
              <Marker position={volunteerLoc}>
                <Popup>Your current location</Popup>
              </Marker>
              
              {/* Destination Marker */}
              <Marker position={destinationLoc}>
                <Popup>Destination: {task.id}</Popup>
              </Marker>
            </MapContainer>
          ) : (
            <div className="h-full w-full skeleton" />
          )}

          {/* Map Overlay Controls */}
          <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
            <button className="w-10 h-10 bg-white dark:bg-slate-900 rounded-xl shadow-lg flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50">
              <M icon="my_location" />
            </button>
            <button className="w-10 h-10 bg-white dark:bg-slate-900 rounded-xl shadow-lg flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50">
              <M icon="layers" />
            </button>
          </div>
          
          {/* Rerouting Placeholder */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-black/80 backdrop-blur-md px-4 py-2 rounded-full text-white text-xs font-bold flex items-center gap-2 border border-white/20">
             <M icon="autorenew" className="animate-spin text-sm" /> Rerouting to avoid traffic...
          </div>
        </div>

        {/* Side Details Panel */}
        <div className="w-full lg:w-80 flex flex-col gap-4 overflow-y-auto pr-1">
          {/* Task Details Card */}
          <div className="glass-card p-5 space-y-4">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Destination Address</div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white leading-relaxed">{task.address}</p>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Contact Person</div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{task.contact}</p>
            </div>
            <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-500/20">
              <div className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-1">Special Instructions</div>
              <p className="text-xs text-orange-700 dark:text-orange-300 font-medium">{task.instructions}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="glass-card p-4 space-y-2">
            {status === 'on the way' && (
              <button onClick={() => setStatus('arrived')} className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 hover:bg-blue-700">
                <M icon="location_on" /> Mark Arrived
              </button>
            )}
            {status === 'arrived' && (
              <button onClick={() => setStatus('in progress')} className="w-full py-3 rounded-xl bg-purple-600 text-white font-bold text-sm shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 hover:bg-purple-700">
                <M icon="pending" /> Start Work
              </button>
            )}
            {status === 'in progress' && (
              <button onClick={() => setStatus('completed')} className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 hover:bg-emerald-700">
                <M icon="check_circle" /> Mark Completed
              </button>
            )}
            
            <div className="grid grid-cols-2 gap-2">
              <button className="py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5">
                <M icon="error_outline" className="text-sm" /> Report Delay
              </button>
              <button className="py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5">
                <M icon="group_add" className="text-sm" /> Back Support
              </button>
            </div>
            
            <button className="w-full py-3 mt-2 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 text-[11px] font-bold uppercase tracking-wider hover:bg-slate-50 transition-all">
              Cancel Task Dispatch
            </button>
          </div>
          
          {/* Shortcut: Live Log */}
          <div className="p-4 border-l-4 border-blue-500 bg-blue-50/50 dark:bg-blue-500/5 rounded-r-xl">
             <div className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Admin Broadcast</div>
             <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic">&quot;Traffic reported near Sector 18. Suggest taking the Elevated Road for faster arrival.&quot;</p>
          </div>
        </div>
      </div>
    </div>
  );
}
