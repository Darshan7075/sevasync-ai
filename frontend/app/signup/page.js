'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAppContext } from '../context/AppContext';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function SignupPage() {
  const { signup } = useAppContext();
  const [role, setRole] = useState('NGO Admin');
  const [form, setForm] = useState({ 
    name: '', email: '', password: '', ngo: '', 
    phone: '', location: '', availability: 'Immediate', skills: [] 
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      signup({ ...form, role });
      setIsLoading(false);
    }, 1500);
  };

  const roles = [
    { id: 'NGO Admin', icon: 'corporate_fare', desc: 'Management & Strategic Hub' },
    { id: 'Volunteer', icon: 'person', desc: 'Field Operations & Dispatch' },
    { id: 'Coordinator', icon: 'hub', desc: 'Resource & Network Logistics' },
  ];

  const volunteerSkills = ['Medical', 'Rescue', 'Logistics', 'Food', 'Sanitation', 'Translation'];

  const toggleSkill = (skill) => {
    setForm(prev => ({
      ...prev,
      skills: prev.skills.includes(skill) 
        ? prev.skills.filter(s => s !== skill) 
        : [...prev.skills, skill]
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 animate-fadeIn">
      {/* Back to Home Link */}
      <Link href="/" className="absolute top-10 left-10 flex items-center gap-2 text-slate-500 hover:text-blue-600 font-bold transition-all group">
        <M icon="arrow_back" className="group-hover:-translate-x-1 transition-transform" /> Back to Home
      </Link>

      <div className="w-full max-w-[640px] my-20">
        {/* Logo Section */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl mx-auto mb-6 shadow-2xl shadow-blue-500/30">
            S
          </div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">Enrollment Request</h1>
          <p className="text-slate-500 font-medium">Join the tactical network as a <span className="text-blue-600 font-bold underline">{role}</span></p>
        </div>

        {/* Signup Card */}
        <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] p-12 shadow-2xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-800 transition-all duration-500">
          
          {/* Role Selector Header */}
          <div className="mb-12">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 mb-4 block text-center">Select Tactical Profile</label>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {roles.map(r => (
                  <button 
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`p-5 rounded-[2rem] border-2 transition-all text-left flex flex-col gap-2 relative overflow-hidden ${role === r.id ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-500/10' : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-200'}`}
                  >
                    <M icon={r.icon} className={`text-2xl ${role === r.id ? 'text-blue-600' : 'text-slate-400'}`} />
                    <div>
                       <div className={`text-[11px] font-black uppercase tracking-tight ${role === r.id ? 'text-blue-600' : 'text-slate-900 dark:text-white'}`}>{r.id}</div>
                       <div className="text-[9px] font-medium text-slate-400 leading-tight mt-1">{r.desc}</div>
                    </div>
                    {role === r.id && <div className="absolute top-3 right-3 w-2 h-2 bg-blue-600 rounded-full animate-pulse" />}
                  </button>
                ))}
             </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 animate-fadeIn">
            
            {/* Identity Group */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Full Identity</label>
                <input 
                  type="text" required placeholder="John Doe"
                  value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
                  className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-6 text-sm font-bold outline-none transition-all"
                />
              </div>

              {(role === 'NGO Admin' || role === 'Coordinator') && (
                <div className="space-y-2 animate-fadeInDown">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Organization Name</label>
                  <input 
                    type="text" required={role === 'NGO Admin'}
                    placeholder="Global Relief NGO"
                    value={form.ngo} onChange={(e) => setForm({...form, ngo: e.target.value})}
                    className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-6 text-sm font-bold outline-none transition-all"
                  />
                </div>
              )}

              {role === 'Volunteer' && (
                <div className="space-y-2 animate-fadeInDown">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Secure Phone</label>
                  <input 
                    type="tel" required
                    placeholder="+91 98765 43210"
                    value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})}
                    className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-6 text-sm font-bold outline-none transition-all"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="space-y-2">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Authorized Email</label>
                 <input 
                   type="email" required placeholder="email@organization.org"
                   value={form.email} onChange={(e) => setForm({...form, email: e.target.value})}
                   className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-6 text-sm font-bold outline-none transition-all"
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Security Key</label>
                 <input 
                   type="password" required placeholder="Create a strong key"
                   value={form.password} onChange={(e) => setForm({...form, password: e.target.value})}
                   className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-6 text-sm font-bold outline-none transition-all"
                 />
               </div>
            </div>

            {/* VOLUNTEER SPECIFIC FIELDS */}
            {role === 'Volunteer' && (
              <div className="space-y-8 pt-4 border-t border-slate-50 dark:border-slate-800 animate-fadeInUp">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Base Location</label>
                       <input 
                         type="text" required
                         placeholder="City, Sector, or Zip"
                         value={form.location} onChange={(e) => setForm({...form, location: e.target.value})}
                         className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-6 text-sm font-bold outline-none transition-all"
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Availability</label>
                       <select 
                         value={form.availability} onChange={(e) => setForm({...form, availability: e.target.value})}
                         className="w-full h-16 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-600/20 focus:bg-white dark:focus:bg-slate-900 rounded-2xl px-8 text-sm font-bold outline-none appearance-none"
                       >
                          <option>Immediate</option>
                          <option>Part-time</option>
                          <option>Weekends Only</option>
                          <option>On-Call</option>
                       </select>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Active Specialties (Multi-select)</label>
                    <div className="flex flex-wrap gap-2">
                       {volunteerSkills.map(skill => (
                         <button 
                           key={skill} type="button" 
                           onClick={() => toggleSkill(skill)}
                           className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${form.skills.includes(skill) ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-500'}`}
                         >
                            {skill}
                         </button>
                       ))}
                    </div>
                 </div>
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-xl shadow-blue-500/30 transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait uppercase tracking-[0.2em] text-xs"
            >
              {isLoading ? (
                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Initialize Network Enrollment <M icon="rocket_launch" /></>
              )}
            </button>
          </form>

          <div className="mt-10 pt-10 border-t border-slate-100 dark:border-slate-800 text-center">
            <p className="text-slate-500 font-medium">
              Already authorized? {' '}
              <Link href="/login" className="text-blue-600 font-black hover:underline">Access Command Hub</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Background Decoration */}
      <div className="fixed top-0 right-0 p-40 opacity-5 -z-10 rotate-12 scale-150">
        <M icon="diversity_3" className="text-[30rem]" />
      </div>
    </div>
  );
}
