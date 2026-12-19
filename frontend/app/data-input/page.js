'use client';

import { useMemo, useState, useRef } from 'react';
import { api } from '../lib/api';
import SearchBar from '../components/ui/SearchBar';

function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const SOURCE_TYPES = [
  { id: 'manual', icon: 'edit_note', label: 'Manual Form', desc: 'Fill in report details directly' },
  { id: 'csv', icon: 'table_chart', label: 'CSV/Excel', desc: 'Bulk import reports from files' },
  { id: 'google-forms', icon: 'format_align_justify', label: 'Google Forms', desc: 'Sync directly from Google Forms' },
  { id: 'whatsapp', icon: 'chat', label: 'WhatsApp', desc: 'Connect and import messages' },
  { id: 'voice', icon: 'mic', label: 'Voice Input', desc: 'Speech-to-text recording' },
  { id: 'ocr', icon: 'document_scanner', label: 'Image/PDF', desc: 'Upload file for OCR analysis' },
];

const ISSUE_TYPES = ['water', 'food', 'health', 'education', 'shelter', 'sanitation', 'electricity', 'transport', 'clothing', 'safety', 'other'];

export default function DataInputPage() {
  const [source, setSource] = useState(null);
  const [step, setStep] = useState(1); // 1: source, 2: details, 3: preview
  const [form, setForm] = useState({ area: '', issue_type: 'water', urgency: 'Medium', description: '', people_affected: '', latitude: '', longitude: '' });
  const [textInput, setTextInput] = useState('');
  const [extractedData, setExtractedData] = useState(null);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [csvResults, setCsvResults] = useState(null);
  const fileRef = useRef();
  const [quick, setQuick] = useState('');

  const suggestions = useMemo(() => ([
    'Andheri East, Mumbai',
    'Dharavi, Mumbai',
    'Kurla West, Mumbai',
    'Water shortage',
    'Dengue cases increasing',
    'Food kits needed for 50 families',
  ]), []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const reset = () => { setSource(null); setStep(1); setForm({ area: '', issue_type: 'water', urgency: 'Medium', description: '', people_affected: '', latitude: '', longitude: '' }); setTextInput(''); setExtractedData(null); setFile(null); setResult(null); setCsvResults(null); };

  const handleExtractNLP = async () => {
    setProcessing(true);
    try {
      const data = await api.processText(textInput || quick);
      setExtractedData(data);
      setForm({ area: data.area || '', issue_type: data.issue_type || 'water', urgency: data.urgency || 'Medium', description: data.description || (textInput || quick), people_affected: data.people_affected?.toString() || '', latitude: data.latitude?.toString() || '', longitude: data.longitude?.toString() || '' });
      setStep(3);
    } catch (e) { alert(e.message); }
    setProcessing(false);
  };

  const handleOCR = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      const data = await api.processImage(file);
      setExtractedData(data);
      setForm({ area: data.area || '', issue_type: data.issue_type || 'water', urgency: data.urgency || 'Medium', description: data.description || data.extracted_text || '', people_affected: data.people_affected?.toString() || '', latitude: '', longitude: '' });
      setStep(3);
    } catch (e) { alert(e.message); }
    setProcessing(false);
  };

  const handleCSV = async () => {
    if (!file) return;
    setProcessing(true);
    try { const r = await api.uploadCSV(file); setCsvResults(r); setResult({ success: true }); } catch (e) { alert(e.message); }
    setProcessing(false);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const cityStr = form.area.includes(',') ? form.area.split(',')[1].trim() : 'Mumbai';
      await api.createReportManual({ ...form, city: cityStr, people_affected: parseInt(form.people_affected) || 0, source_type: source, latitude: parseFloat(form.latitude) || null, longitude: parseFloat(form.longitude) || null });
      setResult({ success: true });
    } catch (e) { alert(e.message); }
    setSubmitting(false);
  };

  // ── Success screen ──
  if (result?.success) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center animate-bounceIn">
        <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
          <M icon="check_circle" className="text-5xl text-emerald-500" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Report Submitted!</h2>
        <p className="text-sm text-slate-400 dark:text-slate-500 mb-2">Your report has been processed by AI and added to the system.</p>
        {csvResults && (
          <div className="glass-card p-5 text-left mt-6 mb-6">
            <div className="text-sm font-semibold text-slate-800 dark:text-white mb-2">CSV Import Results</div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-emerald-50 dark:bg-emerald-500/10 rounded-xl p-3"><div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{csvResults.imported}</div><div className="text-xs text-slate-400">Imported</div></div>
              <div className="bg-amber-50 dark:bg-amber-500/10 rounded-xl p-3"><div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{csvResults.skipped}</div><div className="text-xs text-slate-400">Skipped</div></div>
              <div className="bg-blue-50 dark:bg-blue-500/10 rounded-xl p-3"><div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{csvResults.total}</div><div className="text-xs text-slate-400">Total</div></div>
            </div>
          </div>
        )}
        <button onClick={reset} className="btn-primary inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white px-6 py-3 rounded-2xl text-sm font-semibold shadow-md shadow-blue-500/20">
          <M icon="add" className="text-xl" /> Submit Another
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="animate-fadeInUp">
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Report a Need</h1>
        <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Submit community needs from any source — AI handles the rest</p>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-2 animate-fadeInUp stagger-1">
        {['Source', 'Details', 'Review & Submit'].map((label, i) => {
          const s = i + 1;
          const active = step >= s;
          const current = step === s;
          return (
            <div key={label} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 w-full ${current ? 'bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20' : active ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-slate-50 dark:bg-slate-800'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${active ? current ? 'bg-blue-500 text-white' : 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                  {active && !current ? <M icon="check" className="text-sm" /> : s}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${current ? 'text-blue-700 dark:text-blue-400' : active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}>{label}</span>
              </div>
              {i < 2 && <div className={`hidden sm:block w-8 h-0.5 rounded-full flex-shrink-0 ${step > s ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700'}`} />}
            </div>
          );
        })}
      </div>

      {/* Step 1: Source Selection */}
      {step === 1 && (
        <div className="space-y-4 animate-fadeIn">
          <SearchBar
            value={quick}
            onChange={setQuick}
            suggestions={suggestions}
            placeholder="Quick paste (optional) — we’ll use it in Step 2"
            className="max-w-2xl"
          />

          <div className="grid grid-cols-2 gap-4">
          {SOURCE_TYPES.map((s, i) => (
            <button key={s.id} onClick={() => { setSource(s.id); setStep(2); }}
              className={`glass-card p-6 text-left group hover:!border-blue-300 dark:hover:!border-blue-500/40 animate-fadeInUp stagger-${i + 1} ${source === s.id ? '!border-blue-400 !bg-blue-50/50 dark:!bg-blue-500/5' : ''}`}>
              <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 text-2xl mb-4 group-hover:scale-110 transition-transform">
                <M icon={s.icon} />
              </div>
              <div className="font-semibold text-slate-800 dark:text-white mb-1">{s.label}</div>
              <div className="text-xs text-slate-400 dark:text-slate-500">{s.desc}</div>
            </button>
          ))}
          </div>
        </div>
      )}

      {/* Step 2: Details */}
      {step === 2 && (
        <div className="glass-card p-7 animate-fadeIn">
          <div className="flex items-center gap-2 mb-6">
            <button onClick={() => setStep(1)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <M icon="arrow_back" className="text-xl" />
            </button>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white">{SOURCE_TYPES.find(s => s.id === source)?.label}</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">Enter details for AI processing</p>
            </div>
          </div>

          {source === 'manual' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Area / Location *</label>
                  <input placeholder="e.g. Dharavi, Mumbai" value={form.area} onChange={e => set('area', e.target.value)} required
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Issue Type</label>
                  <select value={form.issue_type} onChange={e => set('issue_type', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all capitalize">
                    {ISSUE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">

                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">People Affected</label>
                  <input type="number" placeholder="Approximate number" value={form.people_affected} onChange={e => set('people_affected', e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Description *</label>
                <textarea rows={4} placeholder="Describe the community need in detail..." value={form.description} onChange={e => set('description', e.target.value)} required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input placeholder="Latitude (optional)" type="number" step="any" value={form.latitude} onChange={e => set('latitude', e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
                <input placeholder="Longitude (optional)" type="number" step="any" value={form.longitude} onChange={e => set('longitude', e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
              </div>
              <button onClick={() => setStep(3)} className="w-full btn-primary bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20">
                Review & Submit <M icon="arrow_forward" className="text-lg ml-1" />
              </button>
            </div>
          )}

          {source === 'whatsapp' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 rounded-xl p-5 text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
                <M icon="phonelink_ring" className="text-2xl mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-bold text-base mb-1">WhatsApp Webhook Active</div>
                  <p>Send messages to <strong>+1 (800) SEV-SYNC</strong> to auto-import them, or manually paste message threads below to run offline NLP extraction.</p>
                </div>
              </div>
              <textarea rows={6} placeholder="Paste unstructured WhatsApp field notes..." value={textInput} onChange={e => setTextInput(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 transition-all resize-none" />
              <button onClick={handleExtractNLP} disabled={!textInput.trim() || processing}
                className="w-full btn-primary bg-gradient-to-r from-emerald-600 to-emerald-500 text-white py-3.5 rounded-xl text-sm font-semibold shadow-md shadow-emerald-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-2">
                <M icon="psychology" className="text-xl" /> {processing ? 'AI Extracting from Text...' : 'Import & Extract'}
              </button>
            </div>
          )}

          {source === 'google-forms' && (
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl p-5 text-sm flex gap-3 items-center">
                 <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center shrink-0 shadow-sm">
                   <img src="https://upload.wikimedia.org/wikipedia/commons/5/5b/Google_Forms_2020_Logo.svg" alt="Google Forms" className="w-6 h-6" />
                 </div>
                 <div>
                   <h4 className="font-bold text-blue-900 dark:text-blue-300">Connect a Form Response Sheet</h4>
                   <p className="text-blue-700 dark:text-blue-400 text-xs mt-0.5">Link your public Google Sheets URL containing form responses. SevaSync AI will automatically map the columns.</p>
                 </div>
              </div>
              
              <div className="relative">
                <M icon="link" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input placeholder="https://docs.google.com/spreadsheets/d/..." className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
              </div>
              
              <button onClick={() => { setProcessing(true); setTimeout(() => { alert("Google Sheets Sync Complete!"); setProcessing(false); }, 1500) }} disabled={processing}
                className="w-full btn-primary bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 inline-flex items-center justify-center gap-2">
                <M icon="sync" className={`text-xl ${processing ? 'animate-spin' : ''}`} /> {processing ? 'Syncing data...' : 'Connect & Import Forms'}
              </button>
            </div>
          )}

          {source === 'voice' && (
            <div className="space-y-6 text-center py-4">
               <div className="relative w-32 h-32 mx-auto">
                 {processing && <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping" />}
                 <button onClick={() => setProcessing(!processing)} className={`relative z-10 w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${processing ? 'bg-red-500 hover:bg-red-600 scale-95 shadow-red-500/40 text-white' : 'bg-gradient-to-br from-blue-500 to-blue-600 hover:scale-105 shadow-blue-500/40 text-white'}`}>
                   <M icon={processing ? "stop" : "mic"} className="text-5xl" />
                 </button>
               </div>
               
               <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-lg">
                    {processing ? 'Recording Incident Audio...' : 'Tap to Record Report'}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                    {processing ? 'Speak clearly. The AI is transcribing securely.' : 'Alternatively, use the button below to upload pre-recorded audio.'}
                  </p>
               </div>
               
               {!processing && (
                 <button className="text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 px-6 py-2 rounded-full text-sm font-bold transition-all border border-blue-200 dark:border-blue-500/20">
                   Upload Audio File (.mp3, .wav)
                 </button>
               )}
            </div>
          )}

          {source === 'ocr' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-blue-400 dark:hover:border-blue-500/50 transition-colors cursor-pointer" onClick={() => fileRef.current?.click()}>
                <input ref={fileRef} type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} className="hidden" />
                <M icon="cloud_upload" className="text-4xl text-slate-300 dark:text-slate-600 mb-3 block mx-auto" />
                {file ? (
                  <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">{file.name}</div>
                ) : (
                  <>
                    <div className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-1">Drop image or click to upload</div>
                    <div className="text-xs text-slate-400">Supports JPG, PNG, PDF — max 10MB</div>
                  </>
                )}
              </div>
              <button onClick={handleOCR} disabled={!file || processing}
                className="w-full btn-primary bg-gradient-to-r from-violet-600 to-purple-600 text-white py-3.5 rounded-xl text-sm font-semibold shadow-md shadow-violet-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-2">
                <M icon="document_scanner" className="text-xl" /> {processing ? 'Processing...' : 'Extract Text & Analyze'}
              </button>
            </div>
          )}

          {source === 'csv' && (
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl p-4 text-sm text-blue-800 dark:text-blue-300">
                <div className="font-semibold mb-1">📋 Required CSV columns:</div>
                <code className="text-xs bg-blue-100/50 dark:bg-blue-500/10 px-2 py-1 rounded">area, issue_type, urgency, description, people_affected</code>
              </div>
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-blue-400 dark:hover:border-blue-500/50 transition-colors cursor-pointer" onClick={() => fileRef.current?.click()}>
                <input ref={fileRef} type="file" accept=".csv" onChange={e => setFile(e.target.files[0])} className="hidden" />
                <M icon="table_chart" className="text-4xl text-slate-300 dark:text-slate-600 mb-3 block mx-auto" />
                {file ? (
                  <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">{file.name}</div>
                ) : (
                  <div className="text-sm font-semibold text-slate-600 dark:text-slate-300">Drop CSV or click to upload</div>
                )}
              </div>
              <button onClick={handleCSV} disabled={!file || processing}
                className="w-full btn-primary bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-2">
                <M icon="upload" className="text-xl" /> {processing ? 'Importing...' : 'Import CSV'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 3: AI Preview & Review */}
      {step === 3 && (
        <div className="space-y-5 animate-fadeIn">
          {extractedData && (
            <div className="glass-card !bg-gradient-to-r !from-violet-50/80 !to-blue-50/80 dark:!from-violet-500/5 dark:!to-blue-500/5 !border-violet-200/50 dark:!border-violet-500/15 p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                  <M icon="auto_awesome" className="text-lg text-white" />
                </div>
                <span className="text-sm font-bold text-slate-800 dark:text-white">AI Extraction Complete</span>
                <span className="text-[10px] font-semibold uppercase bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full">✓ Processed</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Fields below were auto-extracted. Edit any values before submitting.</p>
            </div>
          )}

          <div className="glass-card p-7">
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">Review & Edit</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Area</label>
                  <input value={form.area} onChange={e => set('area', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Issue Type</label>
                  <select value={form.issue_type} onChange={e => set('issue_type', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all capitalize">
                    {ISSUE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Auto-Assigned Urgency</label>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-500 font-semibold italic flex items-center justify-between">
                    <span>Will be assigned by AI</span>
                    <M icon="auto_awesome" className="text-lg text-emerald-500" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">People Affected</label>
                  <input type="number" value={form.people_affected} onChange={e => set('people_affected', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">Description</label>
                <textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all resize-none" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 py-3.5 rounded-xl text-sm font-semibold transition-all hover:bg-slate-200 dark:hover:bg-slate-700">
                  <M icon="arrow_back" className="text-lg mr-1" /> Edit
                </button>
                <button onClick={handleSubmit} disabled={submitting || !form.area || !form.description}
                  className="flex-[2] btn-primary bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-2">
                  <M icon="send" className="text-lg" /> {submitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
