'use client';

import { useState, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useAppContext } from '../context/AppContext';
import { toast } from 'react-hot-toast';

// Dynamic import for Leaflet to avoid SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });
const Circle = dynamic(() => import('react-leaflet').then(mod => mod.Circle), { ssr: false });

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function BloodBankPage() {
  const { donors, bloodRequests, bloodStocks, addDonor, createBloodRequest, updateBloodRequest } = useAppContext();
  const [activeTab, setActiveTab] = useState('inventory'); 
  const [selectedRequest, setSelectedRequest] = useState(null);

  // AI Forecast Simulation
  const [forecast, setForecast] = useState({
    trend: 'Rising',
    confidence: 94,
    predictedNeed: 'O- Negative',
    reason: 'Increased trauma reports in Sector 4'
  });

  // Critical Alerts Derived State
  const criticalAlerts = useMemo(() => {
    return bloodStocks.filter(s => s.status === 'Critical').map(s => `${s.blood_group} blood critically low in Gujarat Base`);
  }, [bloodStocks]);

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-32 animate-fadeIn p-4">
      {/* Critical Alert Banner */}
      {criticalAlerts.length > 0 && (
        <div className="bg-red-600 p-4 rounded-[1.5rem] flex items-center justify-between shadow-2xl shadow-red-500/30 animate-pulse relative overflow-hidden group">
           <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-full transition-transform duration-[2000ms]" />
           <div className="flex items-center gap-4 text-white relative z-10">
              <M icon="warning" className="text-2xl" />
              <div className="text-[10px] font-black uppercase tracking-[0.2em]">
                 {criticalAlerts[0]}
              </div>
           </div>
           <button className="px-6 py-2 bg-white text-red-600 rounded-full text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-all relative z-10 shadow-lg">
              Dispatch Request
           </button>
        </div>
      )}

      {/* Strategic Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 bg-slate-900 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-20 opacity-5 rotate-12 scale-150"><M icon="bloodtype" className="text-[20rem]" /></div>
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-16 h-16 bg-red-600 rounded-[1.5rem] flex items-center justify-center text-white shadow-2xl shadow-red-500/30">
                <M icon="emergency" className="text-3xl" />
             </div>
             <div>
                <h1 className="text-4xl font-black text-white tracking-tighter leading-none">Blood Command Center</h1>
                <div className="flex items-center gap-2 mt-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                   <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em]">AI Tactical Intelligence Link Active</span>
                </div>
             </div>
          </div>
          <p className="text-slate-400 font-medium max-w-lg">Emergency inventory matrix, real-time crisis matching, and predictive forecasting engine.</p>
        </div>
        
        <div className="relative z-10 flex bg-white/5 backdrop-blur-md p-2 rounded-[2rem] border border-white/10 shadow-2xl">
          {[
            { id: 'inventory', label: 'Dashboard', icon: 'dashboard' },
            { id: 'emergency', label: 'Tactical Hub', icon: 'emergency_share' },
            { id: 'donors', label: 'Responders', icon: 'group' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-8 py-3.5 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-red-600 text-white shadow-xl shadow-red-500/30 scale-105' : 'text-slate-400 hover:text-white'}`}
            >
              <M icon={tab.icon} /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-12">
        {activeTab === 'inventory' && (
           <InventoryDashboard 
             stocks={bloodStocks} 
             forecast={forecast} 
             requests={bloodRequests}
             onSelectRequest={(r) => { setSelectedRequest(r); setActiveTab('emergency'); }}
           />
        )}
        {activeTab === 'emergency' && (
           <EmergencyHub 
             requests={bloodRequests} 
             donors={donors} 
             selectedRequest={selectedRequest} 
             setSelectedRequest={setSelectedRequest}
             onCreateRequest={createBloodRequest}
             onFulfill={updateBloodRequest}
           />
        )}
        {activeTab === 'donors' && (
           <DonorNetwork donors={donors} onAdd={addDonor} />
        )}
      </div>
    </div>
  );
}

function InventoryDashboard({ stocks, forecast, requests, onSelectRequest }) {
  return (
    <div className="space-y-12 animate-fadeInUp">
       {/* Top Row: AI Outlook & Statistics */}
       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-10 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-xl">
             <div className="flex items-center justify-between mb-8">
                <h3 className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-[0.4em] flex items-center gap-3">
                  <M icon="analytics" className="text-red-500" /> Strategic Inventory Matrix
                </h3>
                <div className="flex items-center gap-4">
                   <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Auto-Refresh: <span className="text-blue-500">Active</span></div>
                   <div className="px-4 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 rounded-full border border-emerald-100 dark:border-emerald-500/20 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Network Stable</span>
                   </div>
                </div>
             </div>

             <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {stocks.map(s => (
                  <div key={s.blood_group} className={`p-6 rounded-[2rem] border-2 transition-all group hover:scale-[1.05] relative overflow-hidden ${s.status === 'Critical' ? 'bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-900/50 shadow-lg shadow-red-500/10' : s.status === 'Low' ? 'bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:border-amber-900/50' : 'bg-slate-50 border-slate-100 dark:bg-slate-800/50 dark:border-slate-800'}`}>
                     <div className="flex justify-between items-start mb-4">
                        <div className={`text-2xl font-black ${s.status === 'Critical' ? 'text-red-600' : s.status === 'Low' ? 'text-amber-600' : 'text-slate-900 dark:text-white'}`}>{s.blood_group}</div>
                        <div className="flex items-center gap-1 text-[9px] font-black uppercase text-emerald-500">
                           <M icon={s.status === 'Critical' ? 'trending_down' : 'trending_up'} className={s.status === 'Critical' ? 'text-red-500' : 'text-emerald-500'} />
                           {s.status === 'Critical' ? '-12%' : '+4%'}
                        </div>
                     </div>
                     <div className="space-y-3">
                        <div className="flex justify-between items-end">
                           <div className="text-3xl font-black tabular-nums tracking-tighter">{s.quantity}</div>
                           <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Units</div>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                           <div 
                             className={`h-full transition-all duration-1000 ${s.status === 'Critical' ? 'bg-red-600' : s.status === 'Low' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                             style={{ width: `${Math.min(100, (s.quantity / 50) * 100)}%` }}
                           />
                        </div>
                        <div className={`text-[8px] font-black uppercase tracking-widest text-center ${s.status === 'Critical' ? 'text-red-500 font-black animate-pulse' : s.status === 'Low' ? 'text-amber-500 font-bold' : 'text-slate-400'}`}>
                           {s.status} Stock
                        </div>
                     </div>
                  </div>
                ))}
             </div>
          </div>

          <div className="lg:col-span-4 bg-red-600 p-10 rounded-[3rem] text-white shadow-2xl shadow-red-500/20 relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-125 transition-transform"><M icon="psychology" className="text-[12rem]" /></div>
             <div className="relative z-10 h-full flex flex-col">
                <div className="text-[10px] font-black uppercase tracking-[0.4em] mb-8 flex items-center gap-2">
                   <M icon="auto_awesome" /> AI Operational Insights
                </div>
                <div className="flex-1 space-y-8">
                   <div>
                      <div className="text-[9px] font-black text-red-200 uppercase tracking-widest mb-2">Demand Vector</div>
                      <div className="text-3xl font-black tracking-tighter flex items-center gap-3">
                         {forecast.trend} Trend <M icon="trending_up" className="text-2xl" />
                      </div>
                   </div>
                   <div className="p-6 bg-white/10 rounded-[2rem] border border-white/10 backdrop-blur-sm">
                      <div className="text-[9px] font-black text-red-100 uppercase tracking-widest mb-2">Predictive Shortage</div>
                      <div className="text-lg font-bold tracking-tight mb-2">Potential {forecast.predictedNeed} crisis within 48h.</div>
                      <p className="text-[10px] font-medium text-red-100 leading-relaxed italic opacity-80">&quot;{forecast.reason}&quot;</p>
                   </div>
                </div>
                <button className="mt-8 h-14 bg-white text-red-600 font-black rounded-2xl text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3">
                   <M icon="notification_important" /> PRE-EMPTIVE BROADCAST
                </button>
             </div>
          </div>
       </div>

       {/* Middle Row: Tactical Activity & Logs */}
       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
             <div className="flex items-center justify-between mb-2 px-6">
                <h3 className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-[0.4em] flex items-center gap-3">
                  <M icon="list_alt" className="text-blue-500" /> Active Emergency Requests
                </h3>
             </div>
             
             <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden">
                <table className="w-full text-left">
                   <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/50">
                         <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Archetype</th>
                         <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Volume</th>
                         <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Urgency</th>
                         <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Target</th>
                         <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Actions</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                      {requests.slice(0, 5).map(r => (
                        <tr key={r.id} onClick={() => onSelectRequest(r)} className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all cursor-pointer">
                           <td className="px-8 py-6">
                              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 font-black flex items-center justify-center text-sm">{r.bloodGroup}</div>
                           </td>
                           <td className="px-8 py-6 text-sm font-black text-slate-900 dark:text-white">{r.units} Units</td>
                           <td className="px-8 py-6">
                              <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${r.urgency === 'High' ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-100 text-slate-500'}`}>{r.urgency}</span>
                           </td>
                           <td className="px-8 py-6 text-[10px] font-bold text-slate-500 uppercase tracking-tight truncate max-w-[150px]">{r.location}</td>
                           <td className="px-8 py-6">
                              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                 <button className="p-2 bg-blue-600 text-white rounded-lg shadow-lg shadow-blue-500/20"><M icon="person_search" /></button>
                                 <button className="p-2 bg-emerald-600 text-white rounded-lg shadow-lg shadow-emerald-500/20"><M icon="local_shipping" /></button>
                              </div>
                           </td>
                        </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>

          <div className="lg:col-span-4 space-y-8">
             <h3 className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-[0.4em] px-6 flex items-center gap-3">
               <M icon="history" className="text-emerald-500" /> Live Activity Feed
             </h3>
             <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-xl space-y-8">
                {[
                  { icon: 'person_search', text: 'Donor matched for O- request', time: '2m ago', color: 'text-blue-500' },
                  { icon: 'local_shipping', text: 'Dispatch started for City General', time: '12m ago', color: 'text-emerald-500' },
                  { icon: 'notification_important', text: 'New emergency request: AB+', time: '24m ago', color: 'text-red-500' },
                  { icon: 'check_circle', text: 'Mission completed: Surat Trauma', time: '1h ago', color: 'text-emerald-500' },
                ].map((act, i) => (
                  <div key={i} className="flex gap-4 group">
                     <div className={`w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center ${act.color} group-hover:scale-110 transition-transform`}>
                        <M icon={act.icon} />
                     </div>
                     <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-black text-slate-800 dark:text-white uppercase tracking-tight">{act.text}</div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{act.time}</div>
                     </div>
                  </div>
                ))}
                <button className="w-full mt-4 py-4 bg-slate-50 dark:bg-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest rounded-2xl hover:bg-slate-100 transition-all">VIEW ALL LOGS</button>
             </div>
          </div>
       </div>
    </div>
  );
}

function EmergencyHub({ requests, donors, selectedRequest, setSelectedRequest, onCreateRequest, onFulfill }) {
  const [showRequestForm, setShowRequestForm] = useState(false);
  
  const filteredMatches = useMemo(() => {
    if (!selectedRequest) return [];
    return donors.filter(d => 
      d.bloodGroup === selectedRequest.bloodGroup && 
      (d.status === 'Available' || d.status === 'available')
    ).sort((a, b) => {
       const aDist = a.city === selectedRequest.location ? 0 : 1;
       const bDist = b.city === selectedRequest.location ? 0 : 1;
       return aDist - bDist;
    });
  }, [selectedRequest, donors]);

  return (
    <div className="space-y-10 animate-fadeInUp">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
         {/* Left: Tactical Coordination Table */}
         <div className="lg:col-span-8 space-y-10">
            <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden">
               <div className="p-10 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-slate-900 text-white">
                  <div>
                     <h3 className="text-[11px] font-black uppercase tracking-[0.4em] flex items-center gap-3">
                       <M icon="broadcast_on_home" className="text-red-500" /> Tactical Dispatch Matrix
                     </h3>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Active emergency response coordination</p>
                  </div>
                  <button onClick={() => setShowRequestForm(true)} className="px-8 py-3.5 bg-red-600 text-white rounded-2xl flex items-center gap-3 shadow-xl shadow-red-500/20 hover:scale-105 transition-all text-[10px] font-black uppercase tracking-widest">
                    <M icon="add" /> INITIATE SIGNAL
                  </button>
               </div>

               <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                     <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50">
                           <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Group</th>
                           <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Units</th>
                           <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Urgency</th>
                           <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Time Left</th>
                           <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Tactical Action</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                        {requests.map(r => (
                          <tr key={r.id} onClick={() => setSelectedRequest(r)} className={`group transition-all cursor-pointer ${selectedRequest?.id === r.id ? 'bg-blue-50/50 dark:bg-blue-500/5' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
                             <td className="px-8 py-6">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${selectedRequest?.id === r.id ? 'bg-red-600 text-white shadow-lg' : 'bg-red-50 dark:bg-red-500/10 text-red-600'}`}>{r.bloodGroup}</div>
                             </td>
                             <td className="px-8 py-6 font-black text-slate-900 dark:text-white tabular-nums">{r.units}</td>
                             <td className="px-8 py-6">
                                <span className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest ${r.urgency === 'High' ? 'bg-red-600 text-white shadow-lg animate-pulse' : 'bg-slate-100 text-slate-500'}`}>{r.urgency}</span>
                             </td>
                             <td className="px-8 py-6 text-[10px] font-black text-slate-400 tabular-nums uppercase">01:24:12 LEFT</td>
                             <td className="px-8 py-6">
                                <div className="flex items-center justify-center gap-3">
                                   <button title="Notify Donors" className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-blue-600 hover:text-white rounded-xl transition-all" onClick={e => { e.stopPropagation(); toast.success('Dispatch broadcast transmitted!'); }}><M icon="notifications_active" /></button>
                                   <button title="Mark Completed" className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-emerald-600 hover:text-white rounded-xl transition-all" onClick={e => { e.stopPropagation(); onFulfill(r.id, 'Completed'); }}><M icon="check_circle" /></button>
                                </div>
                             </td>
                          </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>

            {/* Smart Match Panel */}
            <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 p-10 opacity-5 -rotate-12 translate-x-10 -translate-y-10"><M icon="psychology" className="text-[10rem]" /></div>
               <div className="flex items-center justify-between mb-10 relative z-10">
                  <div>
                     <h3 className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-[0.4em] flex items-center gap-3">
                       <M icon="psychology" className="text-emerald-500" /> AI Match Intelligence
                     </h3>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">{selectedRequest ? `Matching Assets for ${selectedRequest.bloodGroup}` : 'Matrix Offline'}</p>
                  </div>
               </div>

               {!selectedRequest ? (
                  <div className="py-20 text-center space-y-4 bg-slate-50 dark:bg-slate-800/30 rounded-[2.5rem] border-2 border-dashed border-slate-200 dark:border-slate-700">
                     <M icon="search" className="text-6xl text-slate-200" />
                     <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Select Request to Initialize AI Match</p>
                  </div>
               ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                     {filteredMatches.map((d, i) => (
                       <div key={d.id} className={`p-8 rounded-[2.5rem] border-2 transition-all relative overflow-hidden group hover:scale-[1.02] ${i === 0 ? 'bg-emerald-50/30 border-emerald-500 dark:bg-emerald-500/5 shadow-xl' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-800'}`}>
                          {i === 0 && <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[8px] font-black px-6 py-2 rounded-bl-2xl uppercase tracking-widest">98% Compatibility</div>}
                          <div className="flex items-center gap-6 mb-8">
                             <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black shadow-xl ${i === 0 ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>{d.name.charAt(0)}</div>
                             <div>
                                <div className="text-lg font-black text-slate-900 dark:text-white tracking-tight uppercase">{d.name}</div>
                                <div className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mt-1">Available • {d.distance || '0.8'} km</div>
                             </div>
                          </div>
                          <button onClick={() => { onFulfill(selectedRequest.id, 'Dispatched'); toast.success(`Deployment Authorized for ${d.name}`); }} className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest shadow-xl shadow-red-500/20 transition-all active:scale-95 flex items-center justify-center gap-3">
                             <M icon="rocket_launch" /> AUTHORIZE DISPATCH
                          </button>
                       </div>
                     ))}
                  </div>
               )}
            </div>
         </div>

         {/* Right: Map Synchronization */}
         <div className="lg:col-span-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden min-h-[600px] relative sticky top-10">
               <div className="absolute top-8 left-8 z-[10] bg-slate-900 p-5 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-4">
                  <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center text-white shadow-xl">
                     <M icon="radar" className="animate-pulse" />
                  </div>
                  <div>
                     <div className="text-[10px] font-black text-white uppercase tracking-widest">Tactical Radar</div>
                     <div className="text-[8px] font-bold text-red-500 uppercase tracking-widest mt-0.5 animate-pulse">Scanning Asset Network...</div>
                  </div>
               </div>
               
               <div className="w-full h-full min-h-[600px] rounded-[2rem] overflow-hidden grayscale contrast-125 brightness-110 dark:invert dark:hue-rotate-180">
                  {typeof window !== 'undefined' && (
                    <MapContainer center={[22.3072, 73.1812]} zoom={13} scrollWheelZoom={false} className="w-full h-full">
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      {selectedRequest && (
                        <>
                           <Circle center={[22.3072, 73.1812]} radius={3000} pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.1 }} />
                           <Marker position={[22.3072, 73.1812]}>
                              <Popup>
                                 <div className="p-2 text-center">
                                    <div className="text-xs font-black uppercase text-red-600">CRISIS TARGET</div>
                                    <div className="font-bold text-sm">{selectedRequest.location}</div>
                                 </div>
                              </Popup>
                           </Marker>
                           {donors.filter(d => d.bloodGroup === selectedRequest.bloodGroup).map(d => (
                              <Marker key={d.id} position={[22.3072 + (Math.random()-0.5)*0.04, 73.1812 + (Math.random()-0.5)*0.04]}>
                                 <Popup>
                                    <div className="p-2 text-center">
                                       <div className="text-xs font-black uppercase text-blue-600">RESPONDER: {d.name}</div>
                                       <div className="font-bold text-sm tracking-widest">{d.bloodGroup} AVAILABLE</div>
                                    </div>
                                 </Popup>
                              </Marker>
                           ))}
                        </>
                      )}
                    </MapContainer>
                  )}
               </div>
            </div>
         </div>
      </div>

      {showRequestForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-xl animate-fadeIn" onClick={() => setShowRequestForm(false)}>
           <div className="max-w-xl w-full" onClick={e => e.stopPropagation()}>
              <RequestForm onCreate={(data) => { onCreateRequest(data); setShowRequestForm(false); }} />
           </div>
        </div>
      )}
    </div>
  );
}

function RequestForm({ onCreate }) {
  const [form, setForm] = useState({ bloodGroup: 'O-', units: 1, location: '', urgency: 'High', hospital: '', patient: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreate({ ...form, status: 'Pending', timestamp: new Date().toISOString() });
    toast.success('High-priority signal transmitted!');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] shadow-[0_0_100px_rgba(0,0,0,0.3)] p-12 border border-white/10">
       <div className="text-center mb-10">
        <div className="w-20 h-20 bg-red-600 rounded-[2rem] flex items-center justify-center text-white mx-auto mb-6 shadow-2xl shadow-red-500/30 animate-pulse">
          <M icon="emergency" className="text-4xl" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Emergency Dispatch Request</h2>
        <p className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em] mt-3">Priority Signal Matrix</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-2 gap-6">
           <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Blood Archetype</label>
            <select value={form.bloodGroup} onChange={e => setForm({...form, bloodGroup: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-8 py-5 font-black text-slate-800 dark:text-white outline-none appearance-none">
              {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Required Volume</label>
            <input required type="number" min="1" value={form.units} onChange={e => setForm({...form, units: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-8 py-5 font-black text-slate-800 dark:text-white outline-none" />
          </div>
        </div>
        <input placeholder="Target Hospital / Location *" required value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-8 py-5 font-black text-slate-800 dark:text-white outline-none" />
        <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-6 rounded-[2rem] transition-all shadow-2xl shadow-red-500/30 active:scale-95 uppercase tracking-[0.3em]">AUTHORIZE EMERGENCY TRANSMISSION</button>
      </form>
    </div>
  );
}

function DonorNetwork({ donors, onAdd }) {
  const [showAddModal, setShowAddModal] = useState(false);
  return (
    <div className="space-y-12 animate-fadeIn">
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 bg-slate-900 p-12 rounded-[3.5rem] shadow-xl text-white">
          <div>
             <h2 className="text-4xl font-black tracking-tighter mb-2">Responder Network</h2>
             <p className="text-slate-400 font-medium tracking-wide">Coordinate with {donors.length} verified emergency blood responders.</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="h-16 px-12 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-[2rem] text-sm shadow-2xl transition-all flex items-center gap-4 uppercase tracking-widest">
            <M icon="person_add" /> Register New Responder
          </button>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {donors.map(d => (
            <div key={d.id} className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden">
               <div className="flex items-center gap-6 mb-8">
                  <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 text-2xl font-black group-hover:rotate-6 transition-transform">{d.name.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                     <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight truncate uppercase">{d.name}</h3>
                     <div className="flex items-center gap-2 mt-1">
                        <div className={`w-2 h-2 rounded-full ${d.status === 'Available' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{d.status}</span>
                     </div>
                  </div>
                  <div className="w-12 h-12 bg-red-50 dark:bg-red-500/10 rounded-xl flex items-center justify-center text-red-600 font-black text-lg">{d.bloodGroup}</div>
               </div>
               <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-center">
                     <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Sector</div>
                     <div className="text-xs font-black text-slate-800 dark:text-white truncate">{d.area || d.city}</div>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-center">
                     <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Reliability</div>
                     <div className="text-xs font-black text-slate-900 dark:text-white">99.4%</div>
                  </div>
               </div>
               <button className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest hover:bg-blue-600 transition-all flex items-center justify-center gap-3">
                  <M icon="mail" /> SEND TACTICAL ALERT
               </button>
            </div>
          ))}
       </div>

       {showAddModal && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-xl animate-fadeIn" onClick={() => setShowAddModal(false)}>
            <div className="max-w-2xl w-full" onClick={e => e.stopPropagation()}>
               <RegistrationForm onAdd={(data) => { onAdd(data); setShowAddModal(false); }} onClose={() => setShowAddModal(false)} />
            </div>
         </div>
       )}
    </div>
  );
}

function RegistrationForm({ onAdd, onClose }) {
  const [form, setForm] = useState({ name: '', bloodGroup: 'O+', city: '', area: '', phone: '', status: 'Available' });
  const handleSubmit = (e) => { e.preventDefault(); onAdd(form); toast.success('Profile synced to network!'); };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] shadow-2xl p-12 border border-white/10 relative">
      <button onClick={onClose} className="absolute top-10 right-10 p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl text-slate-400"><M icon="close" /></button>
      <div className="text-center mb-10">
        <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center text-white mx-auto mb-6 shadow-2xl shadow-blue-500/30"><M icon="volunteer_activism" className="text-4xl" /></div>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Responder Enrollment</h2>
        <p className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em] mt-3">Verified Life-Support Program</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <input placeholder="Full Identity *" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-8 py-5 font-bold outline-none" />
        <div className="grid grid-cols-2 gap-4">
           <select value={form.bloodGroup} onChange={e => setForm({...form, bloodGroup: e.target.value})} className="bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-8 py-5 font-black outline-none cursor-pointer">
              {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
           </select>
           <input placeholder="Phone *" required value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-8 py-5 font-bold outline-none" />
        </div>
        <button type="submit" className="w-full bg-slate-900 dark:bg-blue-600 text-white font-black py-6 rounded-[2rem] transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-4 text-xs uppercase tracking-[0.3em]"><M icon="verified_user" /> AUTHORIZE REGISTRATION</button>
      </form>
    </div>
  );
}
