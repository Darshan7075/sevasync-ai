'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const getAvatarLetter = (name) => {
  if (!name || typeof name !== "string") return "U";
  return name.trim().charAt(0).toUpperCase();
};

const features = [
  { icon: 'radar', title: 'AI Detection', desc: 'Identify critical needs instantly through WhatsApp, voice, or text.', color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50 dark:bg-blue-500/10' },
  { icon: 'handshake', title: 'Smart Matching', desc: 'Auto-assign tasks to volunteers based on skill, location, and load.', color: 'from-emerald-500 to-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
  { icon: 'map', title: 'Live Map', desc: 'View urgent situations on an interactive heatmap to direct focus.', color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50 dark:bg-blue-500/10' },
  { icon: 'trending_up', title: 'Impact Tracking', desc: 'Measure outcomes dynamically and forecast future resources.', color: 'from-emerald-500 to-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
];

export default function LandingPage() {
  const { user, logout } = useAppContext();

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 font-sans">
      
      {/* ─── Top Navbar ─── */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-screen-xl mx-auto flex items-center justify-between h-20 px-6">
          <Link href="/" className="flex items-center gap-2 group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-blue-600/20 group-hover:rotate-6 transition-transform">S</div>
            <span className="font-black text-slate-900 dark:text-white text-xl tracking-tight">SevaSync <span className="text-blue-600">AI</span></span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-10 font-black text-[10px] uppercase tracking-widest">
            <Link href="/" className="text-slate-900 dark:text-white hover:text-blue-600 transition-colors">Home</Link>
            <Link href="#features" className="text-slate-500 hover:text-blue-600 transition-colors">Features</Link>
            <Link href="/dashboard" className="text-slate-500 hover:text-blue-600 transition-colors">Command Center</Link>
            <Link href="#about" className="text-slate-500 hover:text-blue-600 transition-colors">About</Link>
            
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-2" />
            
            {user ? (
              <div className="flex items-center gap-6">
                <Link href="/dashboard" className="flex items-center gap-3 group">
                   <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-black shadow-lg">
                      {getAvatarLetter(user.name)}
                   </div>
                   <div className="text-left">
                      <div className="text-slate-900 dark:text-white font-black leading-none">{user.name}</div>
                      <div className="text-[8px] text-blue-600 font-black opacity-80 mt-1">OPERATIONAL</div>
                   </div>
                </Link>
                <button onClick={logout} className="text-slate-400 hover:text-red-500 transition-colors font-black">LOGOUT</button>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <Link href="/login" className="text-slate-900 dark:text-white hover:text-blue-600 transition-all font-black border-2 border-slate-100 dark:border-slate-800 px-6 py-2.5 rounded-2xl hover:bg-slate-50 transition-all">LOGIN</Link>
                <Link href="/signup" className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl transition-all shadow-xl shadow-blue-500/20 font-black border-2 border-blue-600">SIGN UP</Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-24 px-6 overflow-hidden">
        {/* Soft Background Gradients */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-950"></div>

        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-6 leading-tight">
            From scattered reports <br />
            to <span className="text-blue-600">smart action</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 mb-12 max-w-2xl mx-auto">
            Helping NGOs manage resources intelligently.
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto mb-10 bg-white dark:bg-slate-900 rounded-[1.5rem] shadow-2xl shadow-blue-900/10 border border-slate-100 dark:border-slate-800 p-3 flex items-center gap-3">
            <M icon="search" className="text-slate-400 ml-3 text-xl" />
            <input 
              type="text" 
              placeholder="Search reports, areas, or volunteers..." 
              className="flex-1 bg-transparent border-none outline-none text-slate-800 dark:text-slate-100 font-bold placeholder:text-slate-400"
            />
            <button className="bg-slate-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-black transition-all shadow-lg active:scale-95">
              Search
            </button>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-5">
            <Link
              href="/data-input"
              className="px-10 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-600/30 transition-all hover:-translate-y-1 flex items-center justify-center gap-3 group"
            >
              <M icon="add_alert" className="group-hover:animate-pulse" /> Report Need
            </Link>
            <Link
              href="/volunteers"
              className="px-10 py-4 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-2 border-slate-100 dark:border-slate-800 hover:border-blue-600/30 rounded-2xl font-black shadow-lg shadow-slate-200/50 dark:shadow-none transition-all hover:-translate-y-1 flex items-center justify-center gap-3"
            >
              <M icon="volunteer_activism" className="text-rose-500" /> Join Volunteer
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Features ─── */}
      <section id="features" className="py-24 bg-slate-50 dark:bg-slate-900 px-6">
        <div className="max-w-screen-xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((f, i) => (
              <div key={i} className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-sm hover:shadow-md transition-shadow border border-slate-100 dark:border-slate-700">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 bg-gradient-to-br ${f.color} text-white shadow-sm`}>
                  <M icon={f.icon} className="text-2xl" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-3">{f.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="py-12 border-t border-slate-100 dark:border-slate-800">
        <div className="max-w-screen-xl mx-auto px-6 text-center text-slate-500 text-sm">
          <p>© 2026 SevaSync AI. Google Hackathon Project.</p>
        </div>
      </footer>
    </div>
  );
}
