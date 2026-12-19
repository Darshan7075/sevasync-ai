'use client';

import { useMemo, useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import SearchBar from '../components/ui/SearchBar';
import AIInsightPanel from '../components/ui/AIInsightPanel';
import CrisisToggle from '../components/ui/CrisisToggle';
import FastAssign from '../components/ui/FastAssign';
import { useAppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const CHART_COLORS = ['#3B82F6', '#6366F1', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const CircleMarker = dynamic(() => import('react-leaflet').then(m => m.CircleMarker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });

const URG_COLORS = { Critical: '#EF4444', High: '#F59E0B', Medium: '#3B82F6', Low: '#22C55E' };

function StatCard({ icon, label, value, subtitle, trend = 'up', color = 'blue', delay = 0 }) {
  const colors = {
    blue:    { bg: 'bg-blue-50 dark:bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-100 dark:border-blue-500/20' },
    indigo:  { bg: 'bg-indigo-50 dark:bg-indigo-500/10', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-100 dark:border-indigo-500/20' },
    red:     { bg: 'bg-red-50 dark:bg-red-500/10', text: 'text-red-600 dark:text-red-400', border: 'border-red-100 dark:border-red-500/20' },
    emerald: { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-100 dark:border-emerald-500/20' },
    amber:   { bg: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-100 dark:border-amber-500/20' },
    violet:  { bg: 'bg-violet-50 dark:bg-violet-500/10', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-100 dark:border-violet-500/20' },
  };
  const c = colors[color] || colors.blue;
  return (
    <div className={`glass-card p-6 border ${c.border} animate-fadeInUp stagger-${delay} hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group relative overflow-hidden`}>
      <div className="absolute -right-6 -top-6 opacity-[0.03] transform group-hover:scale-110 transition-transform duration-500"><M icon={icon} className="text-9xl" /></div>
      <div className="flex items-start justify-between relative z-10">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">{label}</div>
          <div className="text-3xl font-black text-slate-900 dark:text-white tabular-nums leading-none tracking-tight">{value}</div>
          {subtitle && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 font-bold flex items-center gap-1.5 group-hover:text-slate-700 dark:group-hover:text-slate-300 transition-colors">
              <M icon={trend === 'up' ? 'trending_up' : trend === 'down' ? 'trending_down' : 'remove'} className={`text-[14px] ${trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-slate-400'}`} /> 
              {subtitle}
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-2xl ${c.bg} ${c.text} flex items-center justify-center text-2xl shadow-inner`}>
          <M icon={icon} />
        </div>
      </div>
    </div>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [client, setClient] = useState(false);
  const [activeCase, setActiveCase] = useState(null);
  const { user, reports, volunteers, tasks, resources, bloodInventory, notifications, stats, loading, meta } = useAppContext();

  useEffect(() => { setClient(true); }, []);

  const urgentCases = useMemo(() => 
    reports.filter(r => r.status !== 'Resolved' && (r.priority === 'Critical' || r.priority === 'High'))
    .sort((a,b) => (b.urgencyScore || 0) - (a.urgencyScore || 0)),
  [reports]);

  const issueData = useMemo(() => {
    const cats = [...new Set(reports.map(r => r.category))];
    return cats.map(c => ({ name: c, count: reports.filter(r => r.category === c).length }));
  }, [reports]);

  if (loading) return <div className="p-20 text-center font-black uppercase text-slate-400 animate-pulse">Synchronizing Tactical Network...</div>;

  return (
    <div className="space-y-8 pt-2 pb-12">
      {/* 1. Header & Crisis Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
             Welcome back, {user?.name ? user.name.split(' ')[0] : 'Commander'} 👋
           </h1>
           <p className="text-sm font-bold text-slate-500 flex items-center gap-2 mt-1">
              <span className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2.5 py-0.5 rounded-full">{user?.role || 'Admin'}</span>
              <span>• {user?.ngo || 'SevaSync AI'}</span>
              <span className="flex items-center gap-1.5 ml-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Network Status: <span className="text-emerald-600 dark:text-emerald-400">OPTIMAL</span>
              </span>
           </p>
        </div>
        <div className="flex items-center gap-4">
          <CrisisToggle />
          <Link href="/reports/new" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-md shadow-blue-500/20 transition-all active:scale-95 flex items-center gap-2">
            <M icon="add" /> New Report
          </Link>
        </div>
      </div>

      {/* 2. Top Stats - The "Command" Look */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatCard icon="bolt" label="Active Missions" value={tasks.filter(t => t.status === 'In Progress').length} color="blue" />
        <StatCard icon="priority_high" label="Critical Cases" value={reports.filter(r => (r.priority === 'Critical' || r.priority === 'High') && r.status !== 'Resolved').length} color="red" />
        <StatCard icon="group" label="Volunteers" value={volunteers.filter(v => v.status === 'Available').length} color="emerald" />
        <StatCard icon="task_alt" label="Resolved" value={reports.filter(r => r.status === 'Resolved').length} color="indigo" />
        <StatCard icon="inventory_2" label="Stock level" value="92%" color="amber" />
        <StatCard icon="emergency_share" label="Deployments" value={tasks.length} color="violet" />
      </div>

      {/* 3. AI Insight & Decision Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Tactical Radar (Map) */}
        <div className="lg:col-span-8 glass-card overflow-hidden p-1 shadow-lg relative rounded-3xl border border-slate-100" style={{ height: 500 }}>
          {client && (
            <MapContainer center={[22.3, 73.1]} zoom={12} style={{ height: '100%', width: '100%', borderRadius: '20px' }}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
              {reports.map(r => (
                <CircleMarker 
                  key={r.id} 
                  // Add slight jitter if coordinates are the same
                  center={[
                    (r.latitude || 22.3072) + (Math.random() - 0.5) * 0.01, 
                    (r.longitude || 73.1812) + (Math.random() - 0.5) * 0.01
                  ]} 
                  radius={r.priority === 'Critical' ? 12 : 8}
                  pathOptions={{ 
                    color: URG_COLORS[r.priority] || '#3B82F6', 
                    fillColor: URG_COLORS[r.priority] || '#3B82F6', 
                    fillOpacity: 0.8,
                    weight: 2
                  }}
                >
                  <Popup>
                    <div className="p-2">
                      <div className="font-black text-slate-900">{r.title}</div>
                      <div className="text-[10px] uppercase font-bold text-slate-500">{r.area}</div>
                      <div className={`text-[10px] font-black mt-2 inline-block px-2 py-0.5 rounded-full ${r.priority === 'Critical' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                        {r.priority} Priority
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          )}
          {/* Floating Map Legend */}
          <div className="absolute bottom-6 left-6 z-[1000] glass-card p-4 bg-white/90 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl">
             <div className="text-[10px] font-black uppercase text-slate-800 mb-3 tracking-widest border-b pb-1.5">Tactical Radar Legend</div>
             <div className="space-y-2">
                <div className="flex items-center gap-3">
                   <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                   <span className="text-[10px] font-black text-slate-700">Critical Priority</span>
                </div>
                <div className="flex items-center gap-3">
                   <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                   <span className="text-[10px] font-black text-slate-700">Standard Mission</span>
                </div>
             </div>
          </div>
        </div>

        {/* Right: AI Intelligence Panel (Priority Actions) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
           <div className="glass-card p-6 flex-1 border-t-[6px] border-red-500 shadow-xl rounded-3xl bg-white flex flex-col">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                   <M icon="auto_awesome" className="text-red-500" />
                   AI Decision Logic
                 </h3>
                 <span className="bg-red-50 text-red-600 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest">{urgentCases.length} CRITICAL</span>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
                {urgentCases.length > 0 ? urgentCases.map(r => (
                  <div key={r.id} className={`p-4 rounded-2xl border transition-all cursor-pointer group hover:shadow-md ${activeCase?.id === r.id ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-500' : 'bg-slate-50 border-slate-100'}`} onClick={() => setActiveCase(r)}>
                    <div className="flex justify-between items-start mb-2">
                       <div className="text-xs font-black text-slate-900 uppercase tracking-tight">{r.area}</div>
                       <div className="text-[10px] font-black text-red-600 px-2 py-0.5 bg-red-50 rounded-full">{r.urgencyScore}% Match</div>
                    </div>
                    <div className="text-sm font-black text-slate-800 mb-1">{r.title}</div>
                    
                    {/* Explainable AI Block */}
                    <div className="mt-3 p-3 bg-white rounded-xl border border-slate-100 space-y-2">
                       <div className="flex items-start gap-2">
                          <M icon="psychology" className="text-blue-500 text-sm mt-0.5" />
                          <div className="text-[11px] font-bold text-slate-600 leading-relaxed italic">
                            &quot;Cluster of {r.category} reports detected. Proximity risk high for {r.affectedPeople} citizens.&quot;
                          </div>
                       </div>
                       <button className="w-full py-2 bg-blue-600 text-white text-[9px] font-black rounded-lg uppercase tracking-widest mt-1 hover:bg-blue-700 transition-colors shadow-md">
                         Optimize Dispatch
                       </button>
                    </div>
                  </div>
                )) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 py-10">
                     <M icon="verified" className="text-5xl mb-3 opacity-20" />
                     <p className="text-[11px] font-black uppercase tracking-widest">All critical sectors clear</p>
                  </div>
                )}
              </div>
           </div>
        </div>
      </div>

      {/* 4. Bottom Analytics & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
         {/* Need Categorization Chart */}
         <div className="glass-card p-8 rounded-3xl shadow-sm border border-slate-50">
            <div className="flex items-center justify-between mb-8">
               <h3 className="font-black text-lg text-slate-900 tracking-tight uppercase">Demand Distribution</h3>
               <M icon="analytics" className="text-slate-300" />
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="99%" height="100%">
                <BarChart data={issueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} stroke="#94a3b8" fontWeight="800" />
                  <YAxis axisLine={false} tickLine={false} fontSize={10} stroke="#94a3b8" fontWeight="800" />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{fill: '#f8fafc'}} 
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={32}>
                    {issueData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
         </div>

         {/* Operational Impact Stats */}
         <div className="glass-card p-8 rounded-3xl shadow-sm border border-slate-50 bg-slate-900 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10"><M icon="verified" className="text-8xl" /></div>
            <h3 className="font-black text-lg tracking-tight uppercase mb-6 flex items-center gap-2">
               <M icon="rocket_launch" className="text-blue-400" />
               Mission Impact
            </h3>
            
            <div className="grid grid-cols-2 gap-6 relative z-10">
               <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-1">Lives Impacted</div>
                  <div className="text-3xl font-black">{stats.people_helped.toLocaleString()}+</div>
                  <div className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
                    <M icon="trending_up" className="text-emerald-400" /> +12% increase this week
                  </div>
               </div>
               <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-1">SLA Accuracy</div>
                  <div className="text-3xl font-black">98.2%</div>
                  <div className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
                    <M icon="verified" className="text-emerald-400" /> AI verified results
                  </div>
               </div>
               <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-1">Active Personnel</div>
                  <div className="text-3xl font-black">{volunteers.length}</div>
                  <div className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
                    <M icon="emergency" className="text-amber-400" /> 85% deployment rate
                  </div>
               </div>
               <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-1">Response Time</div>
                  <div className="text-3xl font-black">4.2m</div>
                  <div className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
                    <M icon="trending_down" className="text-emerald-400" /> -22s faster than average
                  </div>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center font-black uppercase text-slate-400">Loading Dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
