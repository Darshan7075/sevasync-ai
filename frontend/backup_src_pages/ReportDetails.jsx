'use client';

import { useState, useEffect, use, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { api } from '../../lib/api';
import { toast } from 'react-hot-toast';
import { calculateUrgency, classifyNeeds, generateActionPlan, recommendResources } from '../../lib/ai_engine';
import { useAppContext } from '../../context/AppContext';
import 'leaflet/dist/leaflet.css';

// Dynamic imports for Leaflet to prevent SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const ISSUE_ICONS = { water: '💧', food: '🍚', health: '🏥', education: '📚', shelter: '🏠', sanitation: '🚿', electricity: '⚡', transport: '🚗', clothing: '👕', safety: '🛡️', other: '📋' };

const getUrgencyFromScore = (score) => {
  if (score >= 90) return { label: 'Critical', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-500/10', border: 'border-red-200 dark:border-red-500/20' };
  if (score >= 75) return { label: 'High', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-500/10', border: 'border-orange-200 dark:border-orange-500/20' };
  if (score >= 50) return { label: 'Medium', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10', border: 'border-amber-200 dark:border-amber-500/20' };
  return { label: 'Low', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10', border: 'border-emerald-200 dark:border-emerald-500/20' };
};

const getStatusBadge = (s) => {
  const status = s?.toLowerCase() || 'open';
  if (['completed', 'resolved'].includes(status)) return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20';
  if (['assigned', 'in-progress'].includes(status)) return 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 border-blue-200 dark:border-blue-500/20';
  return 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/20';
};

export default function ReportDetailsPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  
  const { reports, volunteers, tasks, assignVolunteer, loading } = useAppContext();

  const [assigning, setAssigning] = useState(null);

  // Fix for Leaflet marker icon in Next.js
  useEffect(() => {
    import('leaflet').then(L => {
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });
    });
  }, []);

  const report = useMemo(() => reports.find(r => r.id === id || r.case_id === id), [reports, id]);
  const allReports = reports;
  const assignment = useMemo(() => tasks.find(t => t.reportId === id || t.id === id), [tasks, id]);
  
  const suggestedVolunteers = useMemo(() => {
    if (!report) return [];
    // Basic AI match simulation
    return volunteers
      .filter(v => v.status === 'Available')
      .map(v => {
        let score = 50;
        if (v.city === report.city) score += 20;
        if (v.area === report.area) score += 15;
        if (report.issue_type === 'Medical' && v.skill?.includes('Medical')) score += 15;
        if (report.issue_type === 'Rescue' && v.skill?.includes('Rescue')) score += 15;
        return {
          volunteer: v,
          match_score: score,
          distance: (Math.random() * 5 + 0.5).toFixed(1),
          match_reason: `Selected based on high skill proximity and optimal response time in ${v.city}.`
        };
      })
      .sort((a, b) => b.match_score - a.match_score);
  }, [report, volunteers]);

  const handleAssign = (v) => {
    if (report.status === 'Assigned' || report.status === 'Completed' || report.status === 'In Progress') {
      toast.error("This case is already assigned or handled.");
      return;
    }

    setAssigning(v.id);
    
    setTimeout(() => {
      assignVolunteer(report.id, v.id);
      toast.success(`Successfully assigned ${v.name} to Case ${report.case_id || report.id}`);
      setAssigning(null);
    }, 800);
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full animate-pulse"></div>
        <div className="absolute inset-0 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
      <p className="text-slate-500 font-black uppercase tracking-widest text-[10px] animate-pulse">Syncing Case Intelligence...</p>
    </div>
  );

  if (!report) return (
    <div className="max-w-2xl mx-auto mt-20 p-12 bg-white dark:bg-slate-900 rounded-[3rem] text-center shadow-2xl border border-slate-100 dark:border-slate-800">
      <div className="w-20 h-20 bg-red-50 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
        <M icon="error" className="text-4xl text-red-500" />
      </div>
      <h2 className="text-2xl font-black text-slate-900 dark:text-white">Case Retrieval Failed</h2>
      <p className="text-slate-500 mt-2 mb-8 font-medium">The requested incident report could not be found.</p>
      <button onClick={() => router.push('/reports')} className="px-10 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-blue-500/25">
        Return to Dashboard
      </button>
    </div>
  );

  const urgency = getUrgencyFromScore(report.priority_score || calculateUrgency(report).score);
  const plan = generateActionPlan(report);
  const statusSteps = ['Open', 'Assigned', 'In-Progress', 'Completed'];
  const currentStepIdx = statusSteps.findIndex(s => s.toLowerCase() === (report.status?.toLowerCase() === 'pending' ? 'open' : report.status?.toLowerCase()));

  const relatedCases = allReports
    .filter(r => r.id !== report.id && (r.city === report.city || r.issue_type === report.issue_type))
    .slice(0, 3);

  const openInWaze = () => {
    const { latitude, longitude, area, city } = report;
    if (latitude && longitude) window.open(`https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`, '_blank');
    else window.open(`https://waze.com/ul?q=${encodeURIComponent(`${area}, ${city}`)}&navigate=yes`, '_blank');
  };

  const openInGoogleMaps = () => {
    const { latitude, longitude, area, city } = report;
    if (latitude && longitude) window.open(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`, '_blank');
    else window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${area}, ${city}`)}`, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-24 animate-fadeIn px-4 sm:px-6">
      
      {/* 🏛️ PRIMARY IDENTITY HEADER */}
      <div className="glass-card p-6 md:p-8 rounded-[2.5rem] border-t-8 border-t-blue-600 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none hidden lg:block">
          <M icon="foundation" className="text-[140px]" />
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-6">
            <button onClick={() => router.push('/reports')} className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:text-blue-600 transition-all shadow-sm">
              <M icon="arrow_back" className="text-2xl" />
            </button>
            <div>
              <div className="flex items-center gap-2 text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-[0.2em] mb-1">
                <M icon="verified" className="text-[12px]" /> Reported by NGO
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                {report.ngo_name || "Regional Community Support"}
              </h1>
              <div className="flex items-center gap-3 mt-1.5 font-bold text-slate-400 text-sm">
                <span>CASE #{report.case_id}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                <span className="uppercase text-xs tracking-wider">{report.source_type} SOURCE</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
             <button onClick={openInGoogleMaps} className="h-12 px-6 rounded-2xl bg-[#4285F4] text-white text-[11px] font-black flex items-center gap-2 hover:bg-[#3367D6] transition-all shadow-md">
               <M icon="map" /> GOOGLE MAPS
             </button>
             <button onClick={openInWaze} className="h-12 px-6 rounded-2xl bg-[#33CCFF] text-white text-[11px] font-black flex items-center gap-2 hover:bg-[#2BB5E0] transition-all shadow-md">
               <M icon="navigation" /> WAZE
             </button>
             <div className="hidden sm:block w-px h-10 bg-slate-200 dark:bg-slate-800 mx-2" />
             <div className={`px-6 py-3 rounded-2xl border text-[11px] font-black uppercase tracking-widest shadow-sm ${getStatusBadge(report.status)}`}>
                {report.status?.toUpperCase()}
             </div>
          </div>
        </div>

        {/* 🚨 STATUS FLOW TRACKER */}
        <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">
           <div className="flex items-center justify-between max-w-3xl mx-auto px-4">
              {statusSteps.map((step, idx) => (
                <div key={step} className="flex flex-col items-center relative flex-1">
                  {idx < statusSteps.length - 1 && (
                    <div className={`absolute top-5 left-1/2 w-full h-1 z-0 ${idx < currentStepIdx ? 'bg-blue-500' : 'bg-slate-200 dark:bg-slate-800'}`} />
                  )}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center z-10 border-4 ${
                    idx <= currentStepIdx 
                    ? 'bg-blue-600 border-blue-100 dark:border-blue-900 text-white shadow-lg' 
                    : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-300'
                  } transition-all duration-500`}>
                    <M icon={idx < currentStepIdx ? 'check' : idx === currentStepIdx ? 'radio_button_checked' : 'radio_button_unchecked'} className="text-lg" />
                  </div>
                  <span className={`text-[9px] font-black uppercase mt-2 tracking-widest ${idx <= currentStepIdx ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}>{step}</span>
                </div>
              ))}
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* 📍 LEFT COLUMN: LOCATION & DETAILS (8 cols) */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Situation Overview */}
          <div className="glass-card p-8 rounded-[2.5rem] relative overflow-hidden shadow-lg border border-slate-100 dark:border-slate-800">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-4xl shadow-inner border border-blue-100 dark:border-blue-500/20">
                    {ISSUE_ICONS[report.issue_type] || '📋'}
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">MISSION LOCATION</div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white leading-tight">{report.area}</h2>
                    <p className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mt-1">
                      {report.city} • Deployment Zone 4
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                 <div className={`px-5 py-2 rounded-xl border text-[10px] font-black uppercase tracking-[0.15em] shadow-sm ${urgency.bg} ${urgency.color} ${urgency.border}`}>
                    {urgency.label} URGENCY
                 </div>
                 <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                    <M icon="calendar_month" className="text-xs" /> {new Date(report.date_reported).toLocaleDateString()} at {new Date(report.date_reported).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                 </div>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 px-1">
                <M icon="subject" /> Problem Description
              </h3>
              <p className="text-lg text-slate-700 dark:text-slate-200 leading-relaxed font-medium italic px-1">
                &quot;{report.description || "Field intelligence pending for this case. Direct verification required."}&quot;
              </p>
            </div>
          </div>

          {/* Map Integration */}
          <div className="glass-card rounded-[2.5rem] overflow-hidden h-[450px] relative border border-slate-100 dark:border-slate-800 shadow-xl group">
             <div className="absolute top-6 left-6 z-[20] flex items-center gap-2">
                <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                   <M icon="location_on" className="text-red-500" />
                   <span className="text-[10px] font-black text-slate-800 dark:text-white uppercase tracking-wider">{report.area}</span>
                </div>
             </div>
             {typeof window !== 'undefined' && report.latitude && (
               <MapContainer center={[report.latitude, report.longitude]} zoom={15} style={{ height: '100%', width: '100%', zIndex: 10 }}>
                 <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                 <Marker position={[report.latitude, report.longitude]}>
                   <Popup>
                     <div className="p-2">
                        <div className="font-black text-xs uppercase text-blue-600 mb-0.5">MISSION CENTER</div>
                        <div className="text-[10px] font-bold text-slate-800">{report.area}</div>
                     </div>
                   </Popup>
                 </Marker>
                 {suggestedVolunteers.map(v => v.volunteer.latitude && (
                   <Marker key={v.volunteer.id} position={[v.volunteer.latitude, v.volunteer.longitude]} opacity={0.6}>
                      <Popup>
                        <div className="p-1 text-center">
                          <div className="font-black text-[10px] uppercase">{v.volunteer.name}</div>
                          <div className="text-[8px] font-bold text-emerald-500 uppercase">{v.volunteer.skill}</div>
                        </div>
                      </Popup>
                   </Marker>
                 ))}
               </MapContainer>
             )}
          </div>

          {/* Operational Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="glass-card p-8 rounded-[2.5rem]">
               <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-6 flex items-center gap-2">
                 <M icon="query_stats" className="text-blue-500" /> Analytics Summary
               </h3>
               <div className="grid grid-cols-2 gap-y-8">
                 {[
                   { label: 'Impact Scale', value: report.people_affected || '0', sub: 'Affected people', icon: 'groups' },
                   { label: 'Urgency Index', value: `${report.priority_score || 0}%`, sub: urgency.label, icon: 'bolt' },
                   { label: 'Frequency', value: report.duplicate_count > 0 ? `${report.duplicate_count + 1} Hits` : 'Unique', sub: 'Cluster intensity', icon: 'history' },
                   { label: 'Resource Req.', value: plan.resources.length > 0 ? plan.resources.length : '1 Unit', sub: 'Required deploy', icon: 'inventory_2' },
                 ].map((item, i) => (
                   <div key={i}>
                     <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
                       <M icon={item.icon} className="text-xs" />
                       <span className="text-[8px] font-black uppercase tracking-widest">{item.label}</span>
                     </div>
                     <div className="text-xl font-black text-slate-900 dark:text-white">{item.value}</div>
                     <div className="text-[9px] font-bold text-slate-400 uppercase">{item.sub}</div>
                   </div>
                 ))}
               </div>
             </div>
             
             <div className="glass-card p-8 rounded-[2.5rem]">
               <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-6 flex items-center gap-2">
                 <M icon="hub" className="text-amber-500" /> Similar Cases
               </h3>
               <div className="space-y-4">
                 {relatedCases.map(c => (
                   <Link key={c.id} href={`/reports/${c.id}`} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-500 transition-all group">
                      <div className="flex items-center gap-3">
                         <div className="text-xl opacity-80 group-hover:scale-110 transition-transform">{ISSUE_ICONS[c.issue_type]}</div>
                         <div>
                           <div className="text-xs font-black text-slate-800 dark:text-white truncate max-w-[120px]">{c.area}</div>
                           <div className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">CASE #{c.case_id}</div>
                         </div>
                      </div>
                      <M icon="chevron_right" className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                   </Link>
                 ))}
                 {relatedCases.length === 0 && <div className="py-6 text-center text-[10px] font-bold text-slate-400 italic">No clusters found.</div>}
               </div>
             </div>
          </div>

        </div>

        {/* 🧠 RIGHT COLUMN: AI INTELLIGENCE & VOLUNTEERS (4 cols) */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* AI Decision Logic Panel */}
          <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden text-white border-b-8 border-b-blue-600">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <M icon="psychology" className="text-[120px]" />
            </div>
            <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-8 flex items-center gap-2 text-blue-400">
              <M icon="auto_awesome" /> AI Decision Framework
            </h3>
            
            <div className="space-y-8">
               <div className="flex items-center justify-between relative z-10">
                  <div>
                    <div className="text-[9px] font-black text-slate-500 uppercase mb-1 tracking-widest">Priority Score</div>
                    <div className="text-5xl font-black tabular-nums tracking-tighter">{report.priority_score || 0}<span className="text-lg opacity-30">%</span></div>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] font-black text-slate-500 uppercase mb-1 tracking-widest">Risk Level</div>
                    <div className={`text-lg font-black ${urgency.color}`}>{urgency.label}</div>
                  </div>
               </div>

               <div className="space-y-4 relative z-10">
                  <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-white/10 pb-2">Reasoning Analysis</div>
                  {(report.ai_explanation || "Analyzing impact scale, vulnerability clusters, and geospatial resource density.").split('. ').map((s, i) => s && (
                    <div key={i} className="flex items-start gap-3 text-[11px] font-medium text-slate-300 leading-relaxed">
                       <M icon="verified" className="text-blue-500 mt-0.5 shrink-0" />
                       <span>{s}.</span>
                    </div>
                  ))}
               </div>

               <div className="bg-white/5 rounded-2xl p-5 border border-white/5 italic text-[11px] text-slate-400 leading-relaxed relative z-10">
                  &quot;Priority level <b>{urgency.label}</b> based on <b>{report.people_affected} affected citizens</b> and <b>{report.issue_type}</b> criticality.&quot;
               </div>
            </div>
          </div>

          {/* 👥 TOP 4 AI RECOMMENDED VOLUNTEERS */}
          <div className="glass-card p-8 rounded-[2.5rem] shadow-xl border border-slate-100 dark:border-slate-800">
             <div className="flex items-center justify-between mb-8">
                <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <M icon="diversity_3" className="text-emerald-500" /> AI Suggested Responders
                </h3>
                <span className="bg-slate-100 dark:bg-slate-800 text-[9px] font-black px-2.5 py-1 rounded-full text-slate-500">RADIUS: 50KM</span>
             </div>

             <div className="space-y-6">
                {suggestedVolunteers.slice(0, 4).map((v, idx) => (
                  <div key={v.volunteer.id} className={`group relative p-5 rounded-3xl border-2 transition-all duration-300 ${
                    idx === 0 
                    ? 'bg-blue-50/50 dark:bg-blue-500/5 border-blue-400 dark:border-blue-500/50 ring-4 ring-blue-500/10' 
                    : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                  }`}>
                    {idx === 0 && (
                      <div className="absolute -top-3 left-6 px-3 py-1 bg-blue-600 text-white text-[8px] font-black rounded-full shadow-lg shadow-blue-500/30 tracking-widest uppercase">
                        Best Match
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4 mb-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg ${
                        idx === 0 ? 'bg-gradient-to-br from-blue-600 to-indigo-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700'
                      }`}>
                        {v.volunteer.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                           <div className="font-black text-slate-900 dark:text-white truncate pr-2">{v.volunteer.name}</div>
                           <div className="text-[10px] font-black text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded-lg border border-emerald-100 dark:border-emerald-500/20">{v.match_score}%</div>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase">
                          <span className="text-blue-500">{v.volunteer.skill}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span>{v.distance} km away</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                       <div className="bg-slate-100/50 dark:bg-slate-800/50 p-2 rounded-xl text-center">
                          <div className="text-[8px] font-black text-slate-400 uppercase mb-0.5">Rating</div>
                          <div className="text-xs font-black text-amber-500">⭐ {v.volunteer.rating?.toFixed(1) || '5.0'}</div>
                       </div>
                       <div className="bg-slate-100/50 dark:bg-slate-800/50 p-2 rounded-xl text-center">
                          <div className="text-[8px] font-black text-slate-400 uppercase mb-0.5">Status</div>
                          <div className="text-xs font-black text-emerald-500 uppercase tracking-tighter">Available</div>
                       </div>
                    </div>

                    <div className="bg-white/50 dark:bg-slate-950/30 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4">
                       <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                         <M icon="psychology" className="text-[10px]" /> AI Reasoning
                       </div>
                       <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed italic">
                         &quot;{v.match_reason || "Selected based on high skill proximity and optimal response time."}&quot;
                       </p>
                    </div>

                    <button 
                      onClick={() => handleAssign(v.volunteer)}
                      disabled={assigning === v.volunteer.id || report.status === 'Assigned' || report.status === 'Completed' || report.status === 'In-Progress'}
                      className={`w-full py-3 rounded-2xl text-[10px] font-black transition-all shadow-lg flex items-center justify-center gap-2 ${
                        report.status === 'Assigned' || report.status === 'Completed' || report.status === 'In-Progress'
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 cursor-not-allowed shadow-none'
                        : idx === 0 
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/30' 
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600 shadow-slate-200/50'
                      }`}
                    >
                      {assigning === v.volunteer.id ? 'ASSIGNING...' : (report.status === 'Assigned' || report.status === 'In-Progress') ? 'CASE ASSIGNED' : <><M icon="person_add" className="text-xs" /> ASSIGN OPERATIVE</>}
                    </button>
                  </div>
                ))}
                {suggestedVolunteers.length === 0 && (
                   <div className="text-center py-10">
                      <M icon="person_off" className="text-4xl text-slate-200 mb-2" />
                      <p className="text-xs font-bold text-slate-400 italic">No available responders match this criteria.</p>
                   </div>
                )}
             </div>
          </div>

          {/* 🏁 AI ACTION ROADMAP */}
          <div className="bg-gradient-to-br from-slate-900 to-black rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl">
             <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <M icon="auto_mode" className="text-[100px]" />
            </div>
            <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-8 flex items-center gap-2 text-emerald-400">
              <M icon="flag" /> Operational Roadmap
            </h3>
            <div className="space-y-6 mb-10">
              {plan.steps.map((s, i) => (
                <div key={i} className="flex gap-4 relative group">
                   {i < plan.steps.length - 1 && <div className="absolute left-[11px] top-7 w-0.5 h-10 bg-white/10" />}
                   <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center text-[10px] font-black text-emerald-400 shrink-0 border border-emerald-500/30 z-10">
                     <M icon={i === 0 ? 'groups' : i === 1 ? 'inventory_2' : i === 2 ? 'local_shipping' : 'verified'} className="text-[14px]" />
                   </div>
                   <div className="flex-1 min-w-0">
                     <p className="font-bold text-[11px] text-slate-200 leading-tight mb-1">{s}</p>
                     <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{i === 0 ? 'Immediate' : i === 1 ? '+15m' : i === 2 ? '+25m' : 'Final Stage'}</div>
                   </div>
                </div>
              ))}
            </div>
            <div className="pt-6 border-t border-white/10 flex items-center justify-between">
                <div>
                   <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Est. Window</div>
                   <div className="text-sm font-black text-white">{plan.estimated_time}</div>
                </div>
                <div className="text-right">
                   <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Team Size</div>
                   <div className={`text-sm font-black text-white uppercase`}>{plan.team_size}</div>
                </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
