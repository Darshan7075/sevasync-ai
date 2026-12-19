'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function LoginPage() {
  const [email, setEmail] = useState('admin@sevasync.ai');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAppContext();
  const router = useRouter();

  useEffect(() => {
    if (user) router.push('/dashboard');
  }, [user, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // The login function in AppContext handles state and localStorage
      await login(email, password);
    } catch (err) {
      toast.error("Invalid credentials");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full space-y-12">
        
        {/* LOGO AREA */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 text-white rounded-[2rem] text-4xl font-black shadow-2xl shadow-blue-500/40 animate-bounce-slow">
            S
          </div>
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">SevaSync AI</h1>
            <p className="text-xs font-black text-slate-400 uppercase tracking-[0.4em]">Tactical Command Center</p>
          </div>
        </div>

        {/* LOGIN CARD */}
        <div className="bg-white rounded-[3rem] p-10 shadow-2xl border border-slate-100 animate-slideUp">
          <div className="mb-10">
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Authorization</h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Enter command credentials</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Access ID (Email)</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-6 flex items-center text-slate-300 group-focus-within:text-blue-600 transition-colors">
                  <M icon="alternate_email" />
                </div>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-16 bg-slate-50 border border-slate-100 rounded-2xl pl-16 pr-6 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white transition-all"
                  placeholder="admin@sevasync.ai"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Secure Key (Password)</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-6 flex items-center text-slate-300 group-focus-within:text-blue-600 transition-colors">
                  <M icon="lock" />
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-16 bg-slate-50 border border-slate-100 rounded-2xl pl-16 pr-6 text-sm font-bold outline-none focus:border-blue-600 focus:bg-white transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full h-16 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-3"
            >
              {loading ? 'Authenticating...' : (
                <>
                  <M icon="verified_user" /> Authorized Login
                </>
              )}
            </button>
          </form>

          {/* DEMO BADGE */}
          <div className="mt-10 p-6 bg-blue-50 rounded-3xl border border-blue-100">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center text-xl">
                <M icon="info" />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Demo Access Credentials</p>
                <p className="text-[11px] font-bold text-blue-400 leading-relaxed uppercase">
                  ID: admin@sevasync.ai<br/>
                  Key: admin123
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.5em]">Global SevaSync Tactical Network • v2.4.0</p>
        </div>

      </div>
    </div>
  );
}
