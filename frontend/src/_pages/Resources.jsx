'use client';

import { useState, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { useAppContext } from '../context/AppContext';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const CATEGORIES = ['All', 'Medical', 'Consumable', 'Shelter', 'Logistics', 'Equipment', 'Food', 'Water'];

export default function ResourcesPage() {
  const { resources, allocateResource, reports, logs } = useAppContext();
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [selectedResource, setSelectedResource] = useState(null);
  const [showAllocateModal, setShowAllocateModal] = useState(false);

  // Use real open cases
  const CASES = reports.filter(r => ['Assigned', 'In Progress', 'Open', 'Alerted'].includes(r.status));

  // Extract allocation/dispatch logs
  const resourceLogs = logs.filter(l => l.action === 'STOCK_ALERT' || l.action === 'LOGISTICS' || l.message.includes('allocated') || l.message.includes('dispatched') || l.message.includes('Resource')).slice(0, 5);

  const [dispatches, setDispatches] = useState([
    { id: 'DP-401', target: 'SS-1017', status: 'Dispatched', items: '120x Food Packets, 40x Water' },
    { id: 'DP-402', target: 'SS-1018', status: 'Packed', items: '20x First Aid Kits' }
  ]);

  const criticalCount = resources.filter(r => r.status === 'Critical').length;
  const lowCount = resources.filter(r => r.status === 'Low').length;

  const filteredResources = useMemo(() => {
    return resources.filter(r => {
      const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) || r.location.toLowerCase().includes(search.toLowerCase());
      const matchCat = filterCat === 'All' || r.category === filterCat;
      return matchSearch && matchCat;
    });
  }, [resources, search, filterCat]);

  const handleAllocate = (resourceId, qty, caseId) => {
    allocateResource(resourceId, qty);
    const resName = resources.find(r => r.id === resourceId)?.name;
    setDispatches(prev => [{ id: `DP-${Math.floor(Math.random()*1000)}`, target: caseId, status: 'Pending', items: `${qty}x ${resName}` }, ...prev]);
    setShowAllocateModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fadeIn p-4 pb-32">
      {/* Alert Banner */}
      {criticalCount > 0 && (
        <div className="bg-red-600 p-4 rounded-2xl flex items-center justify-between shadow-lg shadow-red-500/20 animate-pulse relative overflow-hidden">
          <div className="flex items-center gap-4 text-white relative z-10">
            <M icon="warning" className="text-2xl" />
            <div className="text-[10px] font-black uppercase tracking-[0.2em]">
              Critical Alert: {criticalCount} Resource{criticalCount > 1 ? 's' : ''} critically low. Immediate restocking required.
            </div>
          </div>
          <button className="px-6 py-2 bg-white text-red-600 rounded-full text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-md">
            View Shortages
          </button>
        </div>
      )}

      {/* Header & Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-4 bg-slate-900 p-10 rounded-[2.5rem] text-white shadow-xl flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12 scale-150"><M icon="inventory" className="text-[15rem]" /></div>
          <div className="relative z-10">
            <h1 className="text-3xl font-black tracking-tighter flex items-center gap-4">
              <M icon="warehouse" className="text-blue-500 text-4xl" /> NGO Resource Command
            </h1>
            <p className="text-slate-400 font-medium mt-2 max-w-lg">Centralized inventory, AI-powered allocation, and tactical dispatch logistics.</p>
          </div>
          <div className="hidden md:flex gap-4 relative z-10">
            <button className="px-6 py-3 bg-blue-600 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg flex items-center gap-2">
              <M icon="add" /> Receive Stock
            </button>
          </div>
        </div>

        {[
          { label: 'Total Unique Resources', value: resources.length, icon: 'category', color: 'text-blue-500' },
          { label: 'Low Stock Items', value: lowCount, icon: 'trending_down', color: 'text-amber-500' },
          { label: 'Critical Shortages', value: criticalCount, icon: 'warning', color: 'text-red-500' },
          { label: 'Active Dispatches', value: dispatches.filter(d => d.status !== 'Delivered').length, icon: 'local_shipping', color: 'text-emerald-500' }
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-lg">
            <div className="flex justify-between items-start mb-2">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color.replace('text-', 'bg-').replace('500', '50 dark:bg-opacity-10')} ${stat.color}`}>
                <M icon={stat.icon} />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">{stat.value}</div>
            </div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Inventory */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <M icon="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search inventory by name or location..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-sm font-bold shadow-sm focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2 md:pb-0">
              {CATEGORIES.map(c => (
                <button
                  key={c}
                  onClick={() => setFilterCat(c)}
                  className={`px-5 py-4 rounded-2xl text-[10px] font-black transition-all whitespace-nowrap uppercase tracking-widest ${
                    filterCat === c
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg'
                      : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-6 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Resource</th>
                  <th className="px-6 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Available</th>
                  <th className="px-6 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest hidden sm:table-cell">Location</th>
                  <th className="px-6 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {filteredResources.map(r => (
                  <tr key={r.id} onClick={() => setSelectedResource(r)} className={`group cursor-pointer transition-all ${selectedResource?.id === r.id ? 'bg-blue-50 dark:bg-blue-500/5' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
                    <td className="px-6 py-5">
                      <div className="font-black text-sm text-slate-900 dark:text-white truncate">{r.name}</div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">{r.category}</div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-black text-lg text-slate-900 dark:text-white tracking-tighter">{r.quantity}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase">{r.unit}</div>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${r.status === 'Critical' ? 'bg-red-600 text-white animate-pulse shadow-lg' : r.status === 'Low' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-5 hidden sm:table-cell">
                      <div className="text-xs font-bold text-slate-600 dark:text-slate-300">{r.location}</div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedResource(r); setShowAllocateModal(true); }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md shadow-blue-500/20 opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        Allocate
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredResources.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-slate-400 text-sm font-bold">No resources found matching your search.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI Recommendation Panel */}
          <div className="bg-indigo-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-20"><M icon="psychology" className="text-[8rem]" /></div>
            <div className="relative z-10">
              <div className="text-[9px] font-black uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                <M icon="auto_awesome" /> AI Supply Chain Forecast
              </div>
              <div className="space-y-4">
                <div className="bg-white/10 border border-white/20 p-5 rounded-2xl backdrop-blur-md">
                  <div className="text-[10px] font-bold text-indigo-200 uppercase mb-1">Ward 4 Flood Response</div>
                  <div className="text-sm font-black mb-2">Recommended Deployment:</div>
                  <ul className="text-xs font-bold space-y-1">
                    <li className="flex items-center gap-2"><M icon="check" className="text-[14px] text-emerald-400" /> 120x Food Packets</li>
                    <li className="flex items-center gap-2"><M icon="check" className="text-[14px] text-emerald-400" /> 40x Water Bottles (1L)</li>
                    <li className="flex items-center gap-2"><M icon="check" className="text-[14px] text-emerald-400" /> 1x Transport Vehicle</li>
                  </ul>
                  <button className="mt-4 w-full py-2 bg-white text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-transform">
                    Auto-Allocate Bundle
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Details Panel */}
          {selectedResource ? (
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-800 shadow-xl animate-scaleIn">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center mb-4">
                    <M icon="inventory_2" className="text-2xl text-blue-500" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">{selectedResource.name}</h3>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">ID: {selectedResource.id}</div>
                </div>
                <button onClick={() => setSelectedResource(null)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><M icon="close" /></button>
              </div>
              
              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-center py-3 border-b border-slate-50 dark:border-slate-800">
                  <span className="text-[10px] font-black text-slate-400 uppercase">Current Stock</span>
                  <span className="text-sm font-black text-slate-900 dark:text-white tabular-nums">{selectedResource.quantity} {selectedResource.unit}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-slate-50 dark:border-slate-800">
                  <span className="text-[10px] font-black text-slate-400 uppercase">Min Threshold</span>
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-300 tabular-nums">{selectedResource.threshold} {selectedResource.unit}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-slate-50 dark:border-slate-800">
                  <span className="text-[10px] font-black text-slate-400 uppercase">Storage</span>
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-300">{selectedResource.location}</span>
                </div>
              </div>
              
              <button 
                onClick={() => setShowAllocateModal(true)}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 transition-all flex justify-center items-center gap-2"
              >
                <M icon="send" /> Allocate Resource
              </button>
            </div>
          ) : (
             <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] p-10 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center min-h-[300px]">
                <M icon="touch_app" className="text-5xl text-slate-300 mb-4" />
                <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest">Select Resource</h4>
                <p className="text-xs text-slate-400 mt-2 font-medium">Click on any inventory item to view detailed telemetry and allocation options.</p>
             </div>
          )}

          {/* Live Logs */}
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-800 shadow-xl">
             <div className="text-[10px] font-black uppercase tracking-[0.3em] mb-6 flex items-center gap-2 text-slate-900 dark:text-white">
                <M icon="history" className="text-slate-400" /> Operational Logs
             </div>
             <div className="space-y-6 relative">
                <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-slate-100 dark:bg-slate-800" />
                {resourceLogs.length > 0 ? resourceLogs.map((log) => (
                  <div key={log.id} className="flex gap-4 relative z-10">
                     <div className={`w-5 h-5 rounded-full mt-0.5 flex items-center justify-center bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 ${log.color || 'text-blue-500'}`}>
                        <M icon={log.icon || 'history'} className="text-[10px]" />
                     </div>
                     <div>
                        <div className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase leading-relaxed">{log.message || log.text}</div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">{log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : log.time}</div>
                     </div>
                  </div>
                )) : <div className="text-xs font-bold text-slate-400 ml-8">No recent logistics logs</div>}
             </div>
          </div>
        </div>
      </div>

      {/* Allocation Modal */}
      {showAllocateModal && selectedResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowAllocateModal(false)}>
           <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 max-w-md w-full animate-scaleIn shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-8">
                 <h2 className="text-xl font-black uppercase tracking-tight">Deploy Resource</h2>
                 <button onClick={() => setShowAllocateModal(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full"><M icon="close" /></button>
              </div>
              <form onSubmit={e => {
                 e.preventDefault();
                 const qty = parseInt(e.target.qty.value, 10);
                 const caseId = e.target.case.value;
                 if (qty > selectedResource.quantity) { toast.error("Insufficient stock!"); return; }
                 handleAllocate(selectedResource.id, qty, caseId);
              }} className="space-y-6">
                 <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase mb-2">Target Case</div>
                    <select name="case" required className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-4 font-bold text-sm outline-none appearance-none">
                       {CASES.map(c => <option key={c.id} value={c.id}>{c.id} — {c.name} ({c.area})</option>)}
                    </select>
                 </div>
                 <div>
                    <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase mb-2">
                       <span>Quantity to Dispatch</span>
                       <span>Max: {selectedResource.quantity}</span>
                    </div>
                    <div className="relative">
                       <input name="qty" type="number" min="1" max={selectedResource.quantity} defaultValue={1} required className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl pl-5 pr-16 py-4 font-black text-xl outline-none" />
                       <span className="absolute right-5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 uppercase">{selectedResource.unit}</span>
                    </div>
                 </div>
                 <button type="submit" className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white py-5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                    CONFIRM DISPATCH
                 </button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
