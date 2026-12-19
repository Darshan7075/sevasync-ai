'use client';

import { useState } from 'react';
import { useCrisis } from '../../ClientLayout';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function CrisisToggle() {
  const { crisis, activate, deactivate } = useCrisis();
  const [showModal, setShowModal] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [type, setType] = useState('Flood');
  const [area, setArea] = useState('Noida');

  const CRISIS_TYPES = [
    { label: 'Flood 🌊', value: 'Flood' },
    { label: 'Fire 🔥', value: 'Fire' },
    { label: 'Earthquake 🌍', value: 'Earthquake' },
    { label: 'Pandemic 🏥', value: 'Medical Outbreak' },
  ];

  const handleActivate = () => {
    activate(type, area);
    toast.success(`CRISIS MODE: ${type} protocol deployed in ${area}`);
    setShowModal(false);
  };

  const handleDeactivate = () => {
    deactivate();
    toast.success("Crisis protocols deactivated. Reverting to normal operations.");
    setShowDeactivateConfirm(false);
  };

  if (crisis) {
    return (
      <>
        <button 
          onClick={() => setShowDeactivateConfirm(true)}
          className="inline-flex items-center gap-2 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 px-5 py-2.5 rounded-2xl text-xs font-black shadow-xl shadow-red-500/20 border border-red-500 animate-pulseNotice transition-all hover:scale-105 active:scale-95"
        >
          <M icon="cancel" className="text-lg" /> DEACTIVATE CRISIS
        </button>

        {showDeactivateConfirm && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-sm w-full shadow-2xl border border-slate-100 dark:border-slate-800 animate-scaleIn">
               <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600">
                     <M icon="info" className="text-3xl" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Deactivate Protocols?</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-relaxed">This will revert the system to autonomous prioritization mode.</p>
               </div>
               <div className="flex gap-4">
                  <button onClick={() => setShowDeactivateConfirm(false)} className="flex-1 py-4 text-xs font-black text-slate-400 hover:text-slate-600">CANCEL</button>
                  <button onClick={handleDeactivate} className="flex-1 bg-slate-900 dark:bg-white dark:text-black text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg">CONFIRM</button>
               </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <button 
        onClick={() => setShowModal(true)}
        className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-2xl text-xs font-black shadow-[0_0_20px_rgba(220,38,38,0.6)] transition-all hover:scale-105 group relative overflow-hidden active:scale-95 animate-pulseGlow"
      >
        <span className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-12" />
        <M icon="emergency" className="text-xl animate-pulse" /> ACTIVATE CRISIS 🚨
      </button>

      {showModal && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-red-950/60 backdrop-blur-xl animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 max-w-lg w-full shadow-[0_0_40px_rgba(220,38,38,0.3)] border border-red-500/30 animate-scaleIn relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none"><M icon="emergency_share" className="text-9xl text-red-600" /></div>
            
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-red-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-red-600/40 text-white animate-pulseEmergency">
                <M icon="warning" className="text-4xl animate-bounce" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">Are you sure you want to activate Crisis Mode?</h2>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.1em]">This will override standard operations and notify all responders.</p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block ml-1">Event Classification</label>
                <div className="grid grid-cols-2 gap-3">
                  {CRISIS_TYPES.map(t => (
                    <button 
                      key={t.value}
                      onClick={() => setType(t.value)}
                      className={`py-4 px-2 rounded-2xl text-[10px] font-black transition-all border-2 uppercase tracking-widest ${type === t.value ? 'bg-red-600 border-red-600 text-white shadow-lg shadow-red-600/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-400'}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block ml-1">Geographical Focus</label>
                <div className="relative">
                   <M icon="location_on" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                   <input 
                     type="text" 
                     value={area}
                     onChange={(e) => setArea(e.target.value)}
                     placeholder="Specify impact zone (e.g. Noida Sector 62)"
                     className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:border-red-500 outline-none transition-all placeholder:text-slate-400/50"
                   />
                </div>
              </div>

              <div className="pt-6 flex gap-4">
                <button onClick={() => setShowModal(false)} className="flex-1 py-4 text-xs font-black text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 rounded-2xl transition-all hover:bg-slate-200 dark:hover:bg-slate-700">
                  CANCEL
                </button>
                <button 
                  onClick={handleActivate}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-2xl py-4 text-[11px] font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(220,38,38,0.5)] active:scale-95 transition-all"
                >
                  YES, ACTIVATE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
