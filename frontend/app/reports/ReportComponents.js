'use client';

import React from 'react';

export function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export function StatCard({ title, value, icon, color }) {
  const colors = {
    red: 'bg-red-50 text-red-600 border-red-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    slate: 'bg-slate-50 text-slate-600 border-slate-100'
  };

  return (
    <div className={`p-6 rounded-[2rem] border ${colors[color] || colors.slate} flex items-center justify-between shadow-sm hover:shadow-md transition-all`}>
      <div>
        <div className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-70">{title}</div>
        <div className="text-2xl font-black">{value}</div>
      </div>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-white shadow-sm`}>
        <M icon={icon} className="text-xl" />
      </div>
    </div>
  );
}

export function ReportBadge({ type, value }) {
  const configs = {
    priority: {
      Critical: 'bg-red-600 text-white',
      High: 'bg-orange-500 text-white',
      Medium: 'bg-yellow-400 text-slate-900',
      Low: 'bg-emerald-500 text-white'
    },
    status: {
      Pending: 'bg-slate-100 text-slate-600',
      'In Progress': 'bg-blue-600 text-white',
      Resolved: 'bg-emerald-600 text-white'
    }
  };

  return (
    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${configs[type][value] || 'bg-slate-100 text-slate-400'}`}>
      {value}
    </span>
  );
}

export function ReportDetailsModal({ report, onClose, onAction }) {
  if (!report) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div className="bg-white rounded-[3rem] shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-slideUp" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{report.case_id}</div>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{report.issue_type}</h2>
          </div>
          <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-red-500 transition-all">
            <M icon="close" className="text-xl" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Left Column */}
            <div className="space-y-8">
              <section>
                <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <M icon="description" className="text-sm" /> Situation Report
                </h3>
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <p className="text-sm font-medium text-slate-700 leading-relaxed italic italic">"{report.description}"</p>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                   <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Reporter</div>
                   <div className="text-sm font-black text-slate-800">{report.reporter}</div>
                </div>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                   <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Contact</div>
                   <div className="text-sm font-black text-slate-800">{report.contact}</div>
                </div>
              </div>

              <section>
                <h3 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <M icon="history" className="text-sm" /> Activity Timeline
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-[10px] font-black shrink-0">1</div>
                    <div>
                      <div className="text-xs font-black text-slate-800">Report Logged</div>
                      <div className="text-[10px] text-slate-400">{new Date(report.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                  {report.status !== 'Pending' && (
                    <div className="flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-black shrink-0">2</div>
                      <div>
                        <div className="text-xs font-black text-slate-800">Status Updated to {report.status}</div>
                        <div className="text-[10px] text-slate-400">Tactical update processed</div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Right Column */}
            <div className="space-y-8">
               <section>
                <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <M icon="location_on" className="text-sm" /> Geospatial Intelligence
                </h3>
                <div className="aspect-video bg-slate-100 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 overflow-hidden relative group">
                   <img src={`https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/pin-s-l+f00(${report.longitude},${report.latitude})/${report.longitude},${report.latitude},13/600x300?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ''}`} alt="map" className="w-full h-full object-cover opacity-50 grayscale group-hover:grayscale-0 transition-all" />
                   <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/20 backdrop-blur-[2px]">
                      <M icon="map" className="text-4xl text-blue-600" />
                      <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">{report.area}, {report.city}</span>
                   </div>
                </div>
              </section>

              <section className="bg-slate-900 p-8 rounded-[2.5rem] text-white relative overflow-hidden shadow-xl">
                 <M icon="psychology" className="absolute top-0 right-0 text-7xl opacity-10 -mr-4 -mt-4" />
                 <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4">AI Tactical Analysis</h3>
                 <div className="space-y-4">
                    <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-1">Recommended Action</div>
                       <div className="text-sm font-black text-blue-100">Immediate deployment of rescue assets and medical triage.</div>
                    </div>
                    <div>
                       <div className="text-[9px] font-bold text-slate-400 uppercase mb-1">Resource Priority</div>
                       <div className="text-sm font-black text-blue-100">{report.priority === 'Critical' ? 'P0 - Highest Level' : 'P1 - Strategic Response'}</div>
                    </div>
                 </div>
              </section>

              <section>
                 <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Personnel Assigned</h3>
                 <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-black text-white text-xs">
                       {report.assignedVolunteer !== 'None' ? report.assignedVolunteer.charAt(0) : '?'}
                    </div>
                    <div>
                       <div className="text-sm font-black text-slate-900">{report.assignedVolunteer !== 'None' ? report.assignedVolunteer : 'Unassigned'}</div>
                       <div className="text-[9px] text-slate-400 uppercase font-black">Tactical Responder</div>
                    </div>
                 </div>
              </section>
            </div>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex gap-4">
          <button 
            onClick={() => onAction(report.id, 'In Progress')}
            disabled={report.status === 'In Progress'}
            className="flex-1 h-14 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-blue-700 disabled:opacity-50"
          >
            <M icon="pending" /> Mark In Progress
          </button>
          <button 
            onClick={() => onAction(report.id, 'Resolved')}
            disabled={report.status === 'Resolved'}
            className="flex-1 h-14 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-emerald-700 disabled:opacity-50"
          >
            <M icon="verified" /> Mark Resolved
          </button>
          <button className="h-14 px-8 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3">
             <M icon="person_add" /> Assign Volunteer
          </button>
        </div>
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
}
