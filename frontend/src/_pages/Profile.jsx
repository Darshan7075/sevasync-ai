'use client';
import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import M from '../components/ui/MaterialIcon';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, setUser } = useAppContext();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(user || {});

  const handleSave = () => {
    setUser(formData);
    localStorage.setItem('sevasync_user', JSON.stringify(formData));
    setIsEditing(false);
    toast.success("Tactical profile updated.");
  };

  if (!user) return <div className="p-10 text-center font-black uppercase text-slate-400">Loading Tactical Profile...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        {/* Header/Cover */}
        <div className="h-48 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
          <div className="absolute inset-0 bg-black/10" />
          <button 
            onClick={() => setIsEditing(true)}
            className="absolute bottom-6 right-8 px-6 py-2.5 bg-white/20 backdrop-blur-md text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/30 transition-all border border-white/30 z-10"
          >
            Edit Profile
          </button>
        </div>

        {/* Content */}
        <div className="px-10 pb-12 -mt-16 relative z-10">
          <div className="flex flex-col md:flex-row items-end gap-6 mb-12">
            <div className="w-32 h-32 rounded-[2.5rem] bg-slate-900 border-4 border-white dark:border-slate-800 shadow-2xl overflow-hidden relative group">
               <div className="w-full h-full flex items-center justify-center bg-blue-600 text-white text-4xl font-black">
                 {user.name?.charAt(0)}
               </div>
               <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
                <M icon="photo_camera" className="text-white text-2xl" />
              </div>
            </div>
            <div className="pb-4 flex-1 text-center md:text-left">
              <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">{user.name}</h1>
              <div className="flex items-center justify-center md:justify-start gap-2 mt-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{user.role} • Active Status</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-8">
              <div className="text-left">
                <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-6 border-b dark:border-slate-800 pb-2">Organization Intelligence</h3>
                <div className="space-y-6">
                   <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-blue-500 shadow-inner"><M icon="corporate_fare" /></div>
                     <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Affiliated NGO</div>
                       <div className="text-sm font-black text-slate-800 dark:text-white uppercase">{user.ngo || 'SevaSync Global'}</div>
                     </div>
                   </div>
                   <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-blue-500 shadow-inner"><M icon="badge" /></div>
                     <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Tactical Role</div>
                       <div className="text-sm font-black text-slate-800 dark:text-white uppercase">{user.role}</div>
                     </div>
                   </div>
                   <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-blue-500 shadow-inner"><M icon="explore" /></div>
                     <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Operational Area</div>
                       <div className="text-sm font-black text-slate-800 dark:text-white uppercase">{user.city || 'Vadodara'}, {user.state || 'Gujarat'}</div>
                     </div>
                   </div>
                </div>
              </div>

              <div className="pt-8 border-t border-slate-50 dark:border-slate-800">
                 <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-6 border-b dark:border-slate-800 pb-2">System Access</h3>
                 <div className="flex gap-4">
                    <button className="flex-1 py-3.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all border border-slate-100 dark:border-slate-700 shadow-sm">Change Security Key</button>
                    <button className="flex-1 py-3.5 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-red-100 transition-all border border-red-100 dark:border-red-900/20 shadow-sm">Revoke Tactical Token</button>
                 </div>
              </div>
            </div>

            <div className="space-y-8">
               <div className="text-left">
                <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-6 border-b dark:border-slate-800 pb-2">Communication Channels</h3>
                <div className="space-y-6">
                   <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-blue-500 shadow-inner"><M icon="mail" /></div>
                     <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Primary Email</div>
                       <div className="text-sm font-black text-slate-800 dark:text-white">{user.email}</div>
                     </div>
                   </div>
                   <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-blue-500 shadow-inner"><M icon="call" /></div>
                     <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Emergency Contact</div>
                       <div className="text-sm font-black text-slate-800 dark:text-white">{user.phone || '+91 98765 43210'}</div>
                     </div>
                   </div>
                </div>
              </div>

              <div className="bg-blue-600 rounded-[2rem] p-8 text-white shadow-2xl shadow-blue-500/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-125 transition-transform"><M icon="military_tech" className="text-8xl" /></div>
                <div className="relative z-10">
                   <div className="flex justify-between items-center mb-6">
                     <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em]">Operational Score</span>
                     <M icon="auto_awesome" />
                   </div>
                   <div className="text-5xl font-black tracking-tighter mb-2">98.4<span className="text-sm ml-2 text-white/60">OPTIMAL</span></div>
                   <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden mb-4">
                      <div className="h-full bg-white rounded-full" style={{ width: '98.4%' }} />
                   </div>
                   <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/80">Level 12 Command Tier • Unified System Link</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isEditing && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-md overflow-hidden shadow-2xl animate-scaleIn border border-white/10" onClick={e => e.stopPropagation()}>
            <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Edit Profile Intel</h3>
              <button onClick={() => setIsEditing(false)} className="p-2 text-slate-400 hover:text-red-500"><M icon="close" /></button>
            </div>
            <div className="p-10 space-y-6">
              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Identity Name</label>
                <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full h-14 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-6 text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" />
              </div>
              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Secure Email</label>
                <input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full h-14 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-6 text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Base City</label>
                  <input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="w-full h-14 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-6 text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" />
                </div>
                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">State Code</label>
                  <input value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} className="w-full h-14 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-6 text-sm font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" />
                </div>
              </div>
              <button onClick={handleSave} className="w-full h-16 bg-blue-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.3em] mt-6 shadow-xl shadow-blue-500/20 active:scale-95 transition-all">Authorize Intelligence Sync</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
