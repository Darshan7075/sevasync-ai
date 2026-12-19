'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

export default function NewReportPage() {
  const router = useRouter();
  const { processNewReport } = useAppContext();
  
  const [step, setStep] = useState(1);
  const [selectedSource, setSelectedSource] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [quickPaste, setQuickPaste] = useState('');
  const [form, setForm] = useState({
    title: '', ngo_name: '', area: '', city: 'Vadodara', zone: '',
    people_affected: '', description: '', issue_type: 'Medical Emergency', source: 'Form'
  });

  const handleAiAssist = () => {
    setAiAnalyzing(true);
    setTimeout(() => {
      setForm({
        ...form,
        title: 'Emergency Food Need',
        people_affected: '85',
        issue_type: 'Food Supply Need',
        description: quickPaste || 'Citizens requiring immediate nutritional support and water in the sector.',
        area: 'Sector 8, Gotri Road'
      });
      setAiAnalyzing(false);
      toast.success("AI Analysis Complete: Data auto-filled.");
    }, 1500);
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (!form.title || !form.area || !form.people_affected || !form.description) {
      toast.error("Please fill in all mission data.");
      return;
    }
    processNewReport({
      ...form,
      people_affected: parseInt(form.people_affected),
      latitude: 22.3 + Math.random() * 0.1,
      longitude: 73.1 + Math.random() * 0.1
    });
    toast.success("Report added successfully. Mission active.");
    router.push('/reports');
  };

  const sourceOptions = [
    { id: 'form', name: 'Manual Form', sub: 'Fill in report details directly', icon: 'edit_note', color: 'bg-blue-50 text-blue-600' },
    { id: 'csv', name: 'CSV/Excel', sub: 'Bulk import reports from files', icon: 'table_view', color: 'bg-emerald-50 text-emerald-600' },
    { id: 'google', name: 'Google Forms', sub: 'Sync data from linked forms', icon: 'description', color: 'bg-purple-50 text-purple-600' },
    { id: 'whatsapp', name: 'WhatsApp', sub: 'Connect and import messages', icon: 'chat', color: 'bg-green-50 text-green-600' },
    { id: 'voice', name: 'Voice Input', sub: 'Speech-to-text recording', icon: 'mic', color: 'bg-red-50 text-red-600' },
    { id: 'image', name: 'Image/PDF', sub: 'Extract data from documents', icon: 'image', color: 'bg-orange-50 text-orange-600' }
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-fadeIn pb-40">
      
      {/* ─── HEADER ─── */}
      <div className="flex justify-between items-start">
         <div className="space-y-2">
            <button 
              onClick={() => router.push('/reports')}
              className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-all mb-4"
            >
               <M icon="arrow_back" /> Back to Reports
            </button>
            <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-none">Report a Need</h1>
            <p className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">Submit community needs from any source — AI handles the rest</p>
         </div>
      </div>

      {/* ─── STEP INDICATOR ─── */}
      <div className="flex items-center justify-center gap-1 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm">
         {[
           { id: 1, label: 'Source' },
           { id: 2, label: 'Details' },
           { id: 3, label: 'Review & Submit' }
         ].map((s, i) => (
           <div key={s.id} className="flex items-center">
              <div className={`px-8 py-3 rounded-full flex items-center gap-3 transition-all duration-500 ${step === s.id ? 'bg-blue-600 text-white shadow-lg' : step > s.id ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-400'}`}>
                 <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${step === s.id ? 'bg-white text-blue-600' : 'bg-current opacity-20'}`}>{s.id}</div>
                 <span className="text-[11px] font-black uppercase tracking-widest">{s.label}</span>
              </div>
              {i < 2 && <div className={`w-16 h-0.5 mx-4 transition-all duration-500 ${step > s.id ? 'bg-blue-600' : 'bg-slate-100'}`} />}
           </div>
         ))}
      </div>

      {/* ─── PAGE CONTENT ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
         <div className="p-12">
            
            {/* STEP 1: SOURCE SELECTION */}
            {step === 1 && (
              <div className="space-y-10 animate-fadeIn">
                 <div className="relative group">
                    <M icon="search" className="absolute left-8 top-1/2 -translate-y-1/2 text-slate-300 text-2xl" />
                    <input 
                      type="text" 
                      placeholder="Quick paste (optional) — we’ll use it in Step 2" 
                      className="w-full h-24 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] pl-20 pr-8 text-sm font-bold focus:ring-8 focus:ring-blue-600/5 transition-all outline-none"
                      value={quickPaste}
                      onChange={e => setQuickPaste(e.target.value)}
                    />
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {sourceOptions.map(opt => (
                      <div 
                        key={opt.id}
                        onClick={() => { setSelectedSource(opt.id); setStep(2); }}
                        className="group bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-10 rounded-[3rem] flex items-center gap-8 transition-all cursor-pointer hover:shadow-2xl hover:border-blue-600 hover:-translate-y-1"
                      >
                         <div className={`w-20 h-20 ${opt.color} rounded-3xl flex items-center justify-center transition-all group-hover:scale-110 shadow-sm`}>
                            <M icon={opt.icon} className="text-4xl" />
                         </div>
                         <div className="text-left space-y-1.5">
                            <div className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">{opt.name}</div>
                            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-none">{opt.sub}</div>
                         </div>
                      </div>
                    ))}
                 </div>
              </div>
            )}

            {/* STEP 2: DETAILS FORM */}
            {step === 2 && (
              <div className="space-y-10 animate-fadeIn">
                 <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-4 text-blue-600">
                       <M icon="info" className="text-2xl" />
                       <span className="text-[11px] font-black uppercase tracking-[0.2em]">Source: {sourceOptions.find(o => o.id === selectedSource)?.name}</span>
                    </div>
                    <button 
                      onClick={handleAiAssist}
                      className="flex items-center gap-3 px-8 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl active:scale-95"
                    >
                       <M icon={aiAnalyzing ? 'sync' : 'psychology'} className={aiAnalyzing ? 'animate-spin text-xl' : 'text-xl'} /> 
                       {aiAnalyzing ? 'Analyzing situational text...' : 'AI Extract & Populate'}
                    </button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Incident Title</label>
                       <input type="text" className="w-full h-16 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl px-8 text-sm font-bold outline-none focus:ring-4 focus:ring-blue-600/5" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">NGO Name</label>
                       <input type="text" className="w-full h-16 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl px-8 text-sm font-bold outline-none" value={form.ngo_name} onChange={e => setForm({...form, ngo_name: e.target.value})} />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Issue Type</label>
                       <select className="w-full h-16 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl px-8 text-sm font-bold outline-none appearance-none" value={form.issue_type} onChange={e => setForm({...form, issue_type: e.target.value})}>
                          <option>Medical Emergency</option>
                          <option>Food Supply Need</option>
                          <option>Water Shortage</option>
                          <option>Evacuation</option>
                          <option>Shelter Need</option>
                       </select>
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">People Affected</label>
                       <input type="number" className="w-full h-16 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl px-8 text-sm font-bold outline-none" value={form.people_affected} onChange={e => setForm({...form, people_affected: e.target.value})} />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Area / Address</label>
                       <input type="text" className="w-full h-16 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl px-8 text-sm font-bold outline-none" value={form.area} onChange={e => setForm({...form, area: e.target.value})} />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Zone / Landmark</label>
                       <input type="text" className="w-full h-16 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl px-8 text-sm font-bold outline-none" value={form.zone} onChange={e => setForm({...form, zone: e.target.value})} />
                    </div>
                 </div>
                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Description</label>
                    <textarea className="w-full h-40 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 text-sm font-bold outline-none resize-none" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                 </div>
                 <div className="flex gap-6 pt-6">
                    <button onClick={() => setStep(1)} className="flex-1 h-20 bg-slate-100 text-slate-600 rounded-[2rem] font-black text-[12px] uppercase tracking-[0.2em] transition-all hover:bg-slate-200">Back</button>
                    <button onClick={() => setStep(3)} className="flex-[2] h-20 bg-blue-600 text-white rounded-[2rem] font-black text-[12px] uppercase tracking-[0.2em] shadow-2xl transition-all hover:bg-blue-700">Review Mission</button>
                 </div>
              </div>
            )}

            {/* STEP 3: REVIEW & SUBMIT */}
            {step === 3 && (
              <div className="space-y-10 animate-fadeIn text-left">
                 <div className="bg-slate-50 dark:bg-slate-800/50 p-12 rounded-[3.5rem] border border-slate-100 dark:border-slate-800 space-y-10">
                    <div className="flex items-center gap-6 text-blue-600">
                       <div className="w-16 h-16 bg-blue-100 rounded-3xl flex items-center justify-center">
                          <M icon="fact_check" className="text-4xl" />
                       </div>
                       <div>
                          <h3 className="text-2xl font-black uppercase tracking-tighter leading-none">Final Review</h3>
                          <p className="text-[10px] font-black text-blue-600/60 uppercase tracking-widest mt-1">Verify incident parameters before submission</p>
                       </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-12">
                       <div className="space-y-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Incident</span>
                          <div className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">{form.title || 'Untitled'}</div>
                       </div>
                       <div className="space-y-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Type</span>
                          <div className="text-lg font-black uppercase tracking-tight text-blue-600">{form.issue_type}</div>
                       </div>
                       <div className="space-y-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Location</span>
                          <div className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">{form.area}, {form.city}</div>
                       </div>
                       <div className="space-y-2">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Impact Scale</span>
                          <div className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">👥 {form.people_affected} People</div>
                       </div>
                    </div>

                    <div className="pt-10 border-t border-slate-200 dark:border-slate-800">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Situational Narrative</span>
                       <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-100 dark:border-slate-800">
                          <p className="text-sm font-bold text-slate-600 dark:text-slate-400 leading-relaxed uppercase">{form.description}</p>
                       </div>
                    </div>
                 </div>

                 <div className="flex gap-6">
                    <button onClick={() => setStep(2)} className="flex-1 h-20 bg-slate-100 text-slate-600 rounded-[2rem] font-black text-[12px] uppercase tracking-[0.2em] transition-all hover:bg-slate-200">Edit Details</button>
                    <button onClick={handleSubmit} className="flex-[2] h-20 bg-slate-900 text-white rounded-[2rem] font-black text-[12px] uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all">Authorize & Submit Report</button>
                 </div>
              </div>
            )}
         </div>
      </div>
    </div>
  );
}
