'use client';

import { useState, useEffect } from 'react';
import { api } from '../lib/api';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function NGOPage() {
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchNgos = async () => {
    try {
      const data = await api.getNgos();
      setNgos(data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { fetchNgos(); }, []);

  return (
    <div className="space-y-6 pt-4 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fadeIn">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">NGO Partners</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Coordinating with {ngos.length} community organizations</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-emerald-500/20 flex items-center gap-2">
          <M icon="handshake" className="text-xl" /> Onboard NGO
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fadeInUp stagger-1">
        {ngos.map((ngo, i) => (
          <div key={ngo.id} className="glass-card p-6 hover:border-blue-300 dark:hover:border-blue-500/30">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 flex items-center justify-center text-2xl font-black">
                {ngo.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white">{ngo.name}</h3>
                <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Active Partner</span>
              </div>
            </div>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <M icon="mail" className="text-lg text-slate-400" />
                <span className="truncate">{ngo.email || 'contact@ngo.org'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <M icon="call" className="text-lg text-slate-400" />
                <span>{ngo.contact || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <M icon="location_on" className="text-lg text-slate-400" />
                <span className="truncate">{ngo.address || 'Gujarat, India'}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Assigned Cases</div>
              <div className="text-lg font-black text-slate-900 dark:text-white">12</div>
            </div>
          </div>
        ))}
        {loading && [1,2,3,4,5,6].map(i => <div key={i} className="h-64 skeleton" />)}
      </div>

      <div className="glass-card p-8 animate-fadeInUp stagger-3">
         <div className="flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Partner with SevaSync AI</h2>
              <p className="text-slate-500 dark:text-slate-400 max-w-xl">
                Are you an NGO looking for better resource allocation? Scale your impact with our AI matching engine and predictive analytics.
              </p>
            </div>
            <button className="px-10 py-4 rounded-2xl border-2 border-emerald-500 text-emerald-600 font-bold hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-all">
               View Partnership Benefits
            </button>
         </div>
      </div>

      {showModal && <AddNgoModal onClose={() => setShowModal(false)} onAdded={fetchNgos} />}
    </div>
  );
}

function AddNgoModal({ onClose, onAdded }) {
  const [form, setForm] = useState({ name: '', email: '', contact: '', address: '' });
  const [members, setMembers] = useState([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('volunteer');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.addNgo({ ...form, members: JSON.stringify(members) });
      onAdded();
      onClose();
    } catch(err) { alert(err.message); }
    setSubmitting(false);
  };

  const addMember = () => {
    if (!newMemberName) return;
    setMembers([...members, { name: newMemberName, role: newMemberRole }]);
    setNewMemberName('');
  };

  const removeMember = (index) => {
    setMembers(members.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-7 max-w-lg w-full max-h-[90vh] overflow-y-auto animate-scaleIn shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Onboard NGO Partner</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><M icon="close" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
             <input placeholder="NGO Name *" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500" />
             <div className="grid grid-cols-2 gap-3">
               <input placeholder="Email *" type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500" />
               <input placeholder="Phone / Contact *" required value={form.contact} onChange={e => setForm({...form, contact: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500" />
             </div>
             <input placeholder="Full Address" value={form.address} onChange={e => setForm({...form, address: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500" />
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
             <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 block">Members Selection</label>
             <div className="flex gap-2 mb-3">
               <input placeholder="Member Name" value={newMemberName} onChange={e => setNewMemberName(e.target.value)} className="flex-1 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500" />
               <select value={newMemberRole} onChange={e => setNewMemberRole(e.target.value)} className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 capitalize">
                 <option value="admin">Admin</option>
                 <option value="volunteer">Volunteer</option>
                 <option value="manager">Manager</option>
               </select>
               <button type="button" onClick={addMember} className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 px-4 rounded-xl font-bold transition-all"><M icon="add" className="text-sm" /></button>
             </div>
             
             {members.length > 0 && (
               <div className="space-y-2 mb-4 max-h-32 overflow-y-auto pr-2">
                 {members.map((m, i) => (
                   <div key={i} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-2 px-3 rounded-lg text-sm border border-slate-100 dark:border-slate-700">
                     <div><span className="font-bold">{m.name}</span> <span className="text-[10px] uppercase ml-2 text-emerald-500 font-bold bg-emerald-50 px-2 py-0.5 rounded text-emerald-600">{m.role}</span></div>
                     <button type="button" onClick={() => removeMember(i)} className="text-red-400 hover:text-red-600"><M icon="delete" className="text-sm" /></button>
                   </div>
                 ))}
               </div>
             )}
          </div>

          <button type="submit" disabled={submitting} className="w-full btn-primary bg-emerald-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-emerald-500/25 disabled:opacity-50">
            {submitting ? 'Registering...' : 'Register NGO'}
          </button>
        </form>
      </div>
    </div>
  );
}
