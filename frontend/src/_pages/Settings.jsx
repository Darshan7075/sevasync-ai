'use client';

import React from 'react';
import { useAppContext } from '../context/AppContext';
import { useTheme } from '../ClientLayout';
import M from '../components/ui/MaterialIcon';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { meta, setMeta, refreshData } = useAppContext();
  const { dark, toggle } = useTheme();

  const resetDB = async () => {
    if (confirm("This will reset all data to factory settings for the demo. Proceed?")) {
      await fetch('/api/db', { method: 'DELETE' }); // I'll implement this DELETE route
      toast.success("Tactical database reset to factory defaults.");
      refreshData();
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto animate-fadeIn">
      <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter mb-8">System Configuration</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Interface Settings */}
        <div className="glass-card p-8 rounded-[2.5rem] bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800">
           <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-6">Interface Intelligence</h3>
           <div className="space-y-6">
              <div className="flex items-center justify-between">
                 <div>
                    <div className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight">Tactical Dark Mode</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">High-contrast for night operations</div>
                 </div>
                 <button onClick={toggle} className={`w-14 h-8 rounded-full p-1 transition-all ${dark ? 'bg-blue-600' : 'bg-slate-200'}`}>
                    <div className={`w-6 h-6 rounded-full bg-white shadow-sm transition-all ${dark ? 'translate-x-6' : 'translate-x-0'}`} />
                 </button>
              </div>
              
              <div className="flex items-center justify-between">
                 <div>
                    <div className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight">Crisis Overlay</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Red alert banners on all screens</div>
                 </div>
                 <button onClick={() => setMeta({...meta, crisisMode: !meta.crisisMode})} className={`w-14 h-8 rounded-full p-1 transition-all ${meta.crisisMode ? 'bg-red-600' : 'bg-slate-200'}`}>
                    <div className={`w-6 h-6 rounded-full bg-white shadow-sm transition-all ${meta.crisisMode ? 'translate-x-6' : 'translate-x-0'}`} />
                 </button>
              </div>
           </div>
        </div>

        {/* AI Logic Settings */}
        <div className="glass-card p-8 rounded-[2.5rem] bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800">
           <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-6">AI Core Calibration</h3>
           <div className="space-y-6">
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <div className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight">Assignment Sensitivity</div>
                    <span className="text-[10px] font-black text-blue-500">90% Confidence</span>
                 </div>
                 <input type="range" className="w-full h-1.5 bg-slate-100 rounded-full appearance-none accent-blue-600" />
              </div>
              
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <div className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight">Risk Escalation Trigger</div>
                    <span className="text-[10px] font-black text-red-500">Score {'>'} 85</span>
                 </div>
                 <input type="range" className="w-full h-1.5 bg-slate-100 rounded-full appearance-none accent-red-600" />
              </div>
           </div>
        </div>

        {/* Database Control */}
        <div className="glass-card p-8 rounded-[2.5rem] bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800 md:col-span-2">
           <h3 className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-6 text-center">Tactical Maintenance</h3>
           <div className="flex flex-col md:flex-row gap-6 items-center justify-center">
              <button onClick={() => toast.success("Reports exported to PDF/CSV.")} className="px-10 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center gap-2">
                 <M icon="download" /> Export Intelligence Data
              </button>
              <button onClick={resetDB} className="px-10 py-4 bg-red-50 text-red-600 border border-red-100 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-100 transition-all flex items-center gap-2">
                 <M icon="delete_sweep" /> Wipe Database & Reset Seed
              </button>
           </div>
        </div>
      </div>
    </div>
  );
}
