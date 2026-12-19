'use client';

import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-xl text-sm">
      <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="text-slate-500 dark:text-slate-400 font-semibold">{p.name}: <strong className="text-slate-900 dark:text-white ml-2">{p.value}</strong></div>
      ))}
    </div>
  );
};

export default function ImpactDashboard() {
  const { stats, reports, tasks, resources, loading } = useAppContext();
  const [animate, setAnimate] = useState(false);
  
  useEffect(() => { setAnimate(true); }, []);

  const casesOverTime = [
    { name: 'Feb', cases: 25 },
    { name: 'Mar', cases: 18 },
    { name: 'Apr', cases: 45 },
    { name: 'May', cases: 30 },
    { name: 'Jun', cases: 85 },
    { name: 'Current', cases: reports.length },
  ];

  const resourceImpact = [
    { name: 'Food Kits', used: resources.find(r => r.category === 'Food')?.stock || 450, color: '#3B82F6' },
    { name: 'Medical', used: resources.find(r => r.category === 'Medical')?.stock || 210, color: '#EF4444' },
    { name: 'Water', used: resources.find(r => r.category === 'Water')?.stock || 800, color: '#22C55E' },
    { name: 'Shelter', used: resources.find(r => r.category === 'Shelter')?.stock || 120, color: '#F59E0B' },
  ];

  if (loading) return <div className="p-20 text-center font-black uppercase text-slate-400">Loading Impact Intelligence...</div>;

  return (
    <div className="space-y-6 max-w-screen-xl mx-auto pb-12">
      <div className="animate-fadeInUp">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
          <M icon="donut_large" className="text-blue-600 dark:text-blue-400 text-4xl" /> Impact Dashboard
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 ml-12">Track real-time community assistance and resource utilization.</p>
      </div>

      {/* BIG NUMBERS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeInUp stagger-1">
        <div className="glass-card p-8 flex items-center gap-6 bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-3xl shadow-xl shadow-blue-500/20 border-none">
          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-md">
            <M icon="volunteer_activism" className="text-4xl" />
          </div>
          <div>
            <div className="text-5xl font-black tabular-nums tracking-tight">{stats.people_helped.toLocaleString()}</div>
            <div className="text-blue-100 font-bold uppercase tracking-widest text-sm mt-1">People Helped</div>
          </div>
        </div>

        <div className="glass-card p-8 flex items-center gap-6 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-3xl shadow-xl shadow-emerald-500/20 border-none">
          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-md">
            <M icon="task_alt" className="text-4xl" />
          </div>
          <div>
            <div className="text-5xl font-black tabular-nums tracking-tight">{stats.completed_assignments}</div>
            <div className="text-emerald-100 font-bold uppercase tracking-widest text-sm mt-1">Tasks Completed</div>
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid md:grid-cols-2 gap-6 animate-fadeInUp stagger-2">
        <div className="glass-card p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">Cases Over Time</h3>
            <span className="text-xs font-bold bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 px-3 py-1 rounded-full">Last 6 Months</span>
          </div>
          <div className="h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
               <LineChart data={casesOverTime}>
                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                 <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}} dy={10} />
                 <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}} dx={-10} />
                 <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '5 5' }} />
                 <Line type="monotone" dataKey="cases" stroke="#3B82F6" strokeWidth={4} dot={{r: 6, fill: '#fff', stroke: '#3B82F6', strokeWidth: 3}} activeDot={{r: 8, strokeWidth: 0, fill: '#2563EB'}} />
               </LineChart>
             </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6 rounded-3xl">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-lg mb-6">Resources In Network</h3>
          <div className="h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={resourceImpact} layout="vertical" margin={{ left: 10 }}>
                 <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                 <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}} />
                 <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}} dx={-10} />
                 <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                 <Bar dataKey="used" radius={[0, 8, 8, 0]} barSize={24}>
                   {resourceImpact.map((e, i) => <Cell key={i} fill={e.color || '#3B82F6'} />)}
                 </Bar>
               </BarChart>
             </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* BEFORE -> AFTER (Progress Bars) */}
      <div className="glass-card p-8 rounded-3xl animate-fadeInUp stagger-3">
        <div className="flex items-center gap-3 mb-8">
           <M icon="compare_arrows" className="text-2xl text-violet-500" />
           <h3 className="font-extrabold text-slate-900 dark:text-white text-xl">Operational Progress Overview</h3>
        </div>
        
        <div className="space-y-8">
          <div>
            <div className="flex justify-between items-end mb-2">
              <div className="font-bold text-slate-700 dark:text-slate-300">Total Response Resolution</div>
              <div className="text-sm font-extrabold text-emerald-500">
                {reports.length > 0 ? Math.round((reports.filter(r => r.status === 'Resolved').length / reports.length) * 100) : 0}% Resolved
              </div>
            </div>
            <div className="relative w-full h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
              <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)] transition-all duration-1000 ease-out" style={{ width: animate ? `${reports.length > 0 ? (reports.filter(r => r.status === 'Resolved').length / reports.length) * 100 : 0}%` : '0%' }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-end mb-2">
              <div className="font-bold text-slate-700 dark:text-slate-300">Active Deployment Coverage</div>
              <div className="text-sm font-extrabold text-blue-500">
                {tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'In Progress').length / tasks.length) * 100) : 0}% Deployed
              </div>
            </div>
            <div className="relative w-full h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
              <div className="h-full bg-gradient-to-r from-blue-400 to-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.4)] transition-all duration-1000 ease-out delay-150" style={{ width: animate ? `${tasks.length > 0 ? (tasks.filter(t => t.status === 'In Progress').length / tasks.length) * 100 : 0}%` : '0%' }}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
