import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Brain,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Users,
  Package,
  MessageSquare,
  RefreshCw,
  Loader2,
  ShieldAlert,
  FileSearch,
  Send,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { aiService } from '../services/api.js';

const CITIES = ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Navsari'];
const ISSUE_TYPES = ['Medical', 'Food', 'Water', 'Shelter', 'Education'];
const VULNERABLE_GROUPS = ['None', 'Children', 'Elderly', 'Disabled', 'Women'];

const QUICK_PROMPTS = [
  'Give me an overview of emergency report urgency and NGO status',
  'Which Medical volunteers are available in Ahmedabad?',
  'Are there any resource shortages or low buffer alerts in Vadodara?',
];

const formatStatusBadge = (rawStatus) => {
  if (rawStatus === 'ready') {
    return {
      label: 'Ready',
      className: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      icon: CheckCircle2,
    };
  }
  if (rawStatus === 'model_missing') {
    return {
      label: 'Not Set Up Yet',
      className: 'bg-amber-50 text-[#D97706] border-amber-200',
      icon: AlertTriangle,
    };
  }
  if (rawStatus === 'local_fallback') {
    return {
      label: 'Basic Mode',
      className: 'bg-[#CCFBF1] text-[#0F766E] border-[#0D9488]/30',
      icon: AlertTriangle,
    };
  }
  if (rawStatus === 'gemini') {
    return {
      label: 'Ready',
      className: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      icon: CheckCircle2,
    };
  }
  return {
    label: 'Unavailable',
    className: 'bg-red-50 text-[#DC2626] border-red-200',
    icon: XCircle,
  };
};

const extractError = (err) => {
  const status = err?.response?.status;
  const detail = err?.response?.data?.detail;
  if (status === 503 && detail && typeof detail === 'object') {
    return {
      isModelMissing: true,
      message: detail.error || 'Model file is not trained yet.',
      hint: detail.hint || 'Run the Stage 2 training script in ml_models/.',
    };
  }
  if (typeof detail === 'string') {
    return { isModelMissing: status === 503, message: detail, hint: null };
  }
  return {
    isModelMissing: false,
    message: err?.message || 'Could not reach the backend API.',
    hint: 'Make sure the FastAPI server is running on port 8000.',
  };
};

const AIInsightsPage = ({ reports = [] }) => {
  const selectableReports = reports.slice(0, 50);

  // System Status
  const [aiStatus, setAiStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState(null);

  // A. Urgency Prediction
  const [urgencyForm, setUrgencyForm] = useState({
    issue_type: 'Medical',
    people_affected: 45,
    area_name: 'Ahmedabad',
    vulnerable_group: 'Elderly',
    source_type: 'Mobile App',
    has_attachment: true,
  });
  const [urgencyResult, setUrgencyResult] = useState(null);
  const [urgencyError, setUrgencyError] = useState(null);
  const [urgencyLoading, setUrgencyLoading] = useState(false);

  // B. Report Classification
  const [classifyForm, setClassifyForm] = useState({
    description: '',
    reported_issue_type: 'Food',
  });
  const [classifyResult, setClassifyResult] = useState(null);
  const [classifyError, setClassifyError] = useState(null);
  const [classifyLoading, setClassifyLoading] = useState(false);

  // C. Smart Volunteer Matching
  const [matchForm, setMatchForm] = useState({
    required_skill: 'Medical',
    location: 'Ahmedabad',
    min_hours_needed: 4,
    top_k: 5,
    preferred_language: '',
  });
  const [matchResult, setMatchResult] = useState(null);
  const [matchError, setMatchError] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);

  // D. Resource Allocation
  const [resourceFilter, setResourceFilter] = useState({
    city_filter: '',
    category_filter: '',
    safety_buffer_ratio: 0.2,
  });
  const [resourceResult, setResourceResult] = useState(null);
  const [resourceError, setResourceError] = useState(null);
  const [resourceLoading, setResourceLoading] = useState(false);

  // E. AI Assistant
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await aiService.getStatus();
      setAiStatus(res.data);
    } catch (err) {
      setStatusError(extractError(err).message);
      setAiStatus(null);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const fetchResources = useCallback(
    async (overrideFilter) => {
      const f = overrideFilter || resourceFilter;
      setResourceLoading(true);
      setResourceError(null);
      try {
        const payload = {
          safety_buffer_ratio: Number(f.safety_buffer_ratio),
        };
        if (f.city_filter) payload.city_filter = f.city_filter;
        if (f.category_filter) payload.category_filter = f.category_filter;
        const res = await aiService.predictResources(payload);
        setResourceResult(res.data);
      } catch (err) {
        setResourceError(extractError(err));
      } finally {
        setResourceLoading(false);
      }
    },
    [resourceFilter]
  );

  useEffect(() => {
    loadStatus();
    fetchResources({ city_filter: '', category_filter: '', safety_buffer_ratio: 0.2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyReportToUrgency = (reportId) => {
    const r = selectableReports.find((item) => String(item.id) === String(reportId));
    if (!r) return;
    setUrgencyForm((prev) => ({
      ...prev,
      issue_type: ISSUE_TYPES.includes(r.issue || r.issue_type)
        ? r.issue || r.issue_type
        : prev.issue_type,
      area_name: CITIES.includes(r.area || r.city) ? r.area || r.city : prev.area_name,
      people_affected: Number(r.people ?? r.people_affected ?? prev.people_affected),
    }));
  };

  const applyReportToClassify = (reportId) => {
    const r = selectableReports.find((item) => String(item.id) === String(reportId));
    if (!r) return;
    setClassifyForm({
      description: r.description || '',
      reported_issue_type: ISSUE_TYPES.includes(r.issue || r.issue_type)
        ? r.issue || r.issue_type
        : 'Food',
    });
  };

  const applyReportToMatch = (reportId) => {
    const r = selectableReports.find((item) => String(item.id) === String(reportId));
    if (!r) return;
    const skill = r.issue || r.issue_type;
    const city = r.area || r.city;
    setMatchForm((prev) => ({
      ...prev,
      required_skill: ['Medical', 'Food', 'Water', 'Rescue', 'Education'].includes(skill)
        ? skill
        : prev.required_skill,
      location: CITIES.includes(city) ? city : prev.location,
    }));
  };

  const handleUrgencySubmit = async (e) => {
    e.preventDefault();
    setUrgencyLoading(true);
    setUrgencyError(null);
    setUrgencyResult(null);
    try {
      const res = await aiService.predictUrgency({
        ...urgencyForm,
        people_affected: Number(urgencyForm.people_affected),
      });
      setUrgencyResult(res.data);
    } catch (err) {
      setUrgencyError(extractError(err));
    } finally {
      setUrgencyLoading(false);
    }
  };

  const handleClassifySubmit = async (e) => {
    e.preventDefault();
    setClassifyLoading(true);
    setClassifyError(null);
    setClassifyResult(null);
    try {
      const res = await aiService.classifyReport(classifyForm);
      setClassifyResult(res.data);
    } catch (err) {
      setClassifyError(extractError(err));
    } finally {
      setClassifyLoading(false);
    }
  };

  const handleMatchSubmit = async (e) => {
    e.preventDefault();
    setMatchLoading(true);
    setMatchError(null);
    try {
      const payload = {
        required_skill: matchForm.required_skill,
        location: matchForm.location,
        min_hours_needed: Number(matchForm.min_hours_needed),
        top_k: Number(matchForm.top_k),
      };
      if (matchForm.preferred_language) {
        payload.preferred_language = matchForm.preferred_language;
      }
      const res = await aiService.matchVolunteers(payload);
      setMatchResult(res.data);
    } catch (err) {
      setMatchError(extractError(err));
    } finally {
      setMatchLoading(false);
    }
  };

  const sendAssistantMessage = async (rawText) => {
    const text = rawText.trim();
    if (!text || chatLoading) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);
    try {
      const res = await aiService.askAssistant({ message: text });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.reply,
          provider: res.data.provider,
          sources: res.data.data_sources_used || [],
          notice: res.data.notice,
          disclaimer: res.data.disclaimer,
        },
      ]);
    } catch (err) {
      setChatError(extractError(err).message);
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    sendAssistantMessage(chatInput);
  };

  const statusItems = [
    { key: 'urgency_ml', label: 'Urgency Check' },
    { key: 'text_classifier_ml', label: 'Request Category Check' },
    { key: 'volunteer_matching', label: 'Find Volunteers' },
    { key: 'resource_allocation', label: 'Supply Planning' },
    { key: 'assistant_provider', label: 'Smart Chat Helper' },
  ];

  const chartData = (resourceResult?.allocations || []).slice(0, 10).map((row) => ({
    name: `${row.city.slice(0, 3)}-${row.category.slice(0, 3)}`,
    Available: row.available_units,
    Demand: row.estimated_demand_units,
  }));

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto">
        {/* Clean Light SaaS Header */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#CCFBF1] text-[#0F766E] text-xs font-semibold">
              <Sparkles size={13} /> Smart Helper
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2.5">
              <Brain size={26} className="text-[#0F766E]" /> Smart Helper &amp; Suggestions
            </h1>
            <p className="text-sm text-[#64748B] max-w-2xl">
              Explore rule-based sample estimates for report urgency, volunteer matching, and resource planning. These are illustrative demo results, not live AI predictions.
            </p>
          </div>
          <button
            onClick={loadStatus}
            disabled={statusLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold transition-colors disabled:opacity-60 self-start md:self-auto"
          >
            <RefreshCw size={15} className={statusLoading ? 'animate-spin' : ''} />
            Refresh Demo Status
          </button>
        </div>

        {/* AI System Status */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">Tools Ready Check</h2>
            {statusLoading && <Loader2 size={16} className="animate-spin text-[#0F766E]" />}
          </div>

          {statusError ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] text-sm flex items-start gap-2">
              <XCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Demo tools unavailable</p>
                <p className="text-xs mt-0.5">{statusError}</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {statusItems.map((item) => {
                const raw = aiStatus?.engines?.[item.key];
                const badge = formatStatusBadge(raw);
                const Icon = badge.icon;
                return (
                  <div
                    key={item.key}
                    className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col gap-2"
                  >
                    <span className="text-xs font-semibold text-[#64748B]">{item.label}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border w-fit ${badge.className}`}
                    >
                      <Icon size={13} />
                      {statusLoading ? 'Checking...' : badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Row 1: Urgency Analysis & Report Classification */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* A. AI Emergency Urgency Analysis */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-red-50 text-[#DC2626]">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">1. Check How Urgent a Request Is</h2>
                <p className="text-xs text-[#64748B]">Enter request details to see if it needs immediate attention</p>
              </div>
            </div>

            {selectableReports.length > 0 && (
              <label className="block text-xs font-medium text-[#64748B]">
                Pre-fill from existing report (optional)
                <select
                  defaultValue=""
                  onChange={(e) => applyReportToUrgency(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                >
                  <option value="">-- Select a report --</option>
                  {selectableReports.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.id} · {r.issue || r.issue_type} · {r.area || r.city} ({r.people || r.people_affected || 0} people)
                    </option>
                  ))}
                </select>
              </label>
            )}

            <form onSubmit={handleUrgencySubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-[#64748B]">
                Issue Type
                <select
                  value={urgencyForm.issue_type}
                  onChange={(e) => setUrgencyForm({ ...urgencyForm, issue_type: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  {ISSUE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                City / Area
                <select
                  value={urgencyForm.area_name}
                  onChange={(e) => setUrgencyForm({ ...urgencyForm, area_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                People Affected
                <input
                  type="number"
                  min={0}
                  value={urgencyForm.people_affected}
                  onChange={(e) => setUrgencyForm({ ...urgencyForm, people_affected: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                />
              </label>
              <label className="text-xs font-medium text-[#64748B]">
                Vulnerable Group
                <select
                  value={urgencyForm.vulnerable_group}
                  onChange={(e) => setUrgencyForm({ ...urgencyForm, vulnerable_group: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  {VULNERABLE_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#64748B] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={urgencyForm.has_attachment}
                  onChange={(e) => setUrgencyForm({ ...urgencyForm, has_attachment: e.target.checked })}
                  className="rounded border-[#E2E8F0]"
                />
                Report includes photo/audio/document attachment
              </label>
              <button
                type="submit"
                disabled={urgencyLoading}
                className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {urgencyLoading && <Loader2 size={15} className="animate-spin" />}
                Analyze Urgency
              </button>
            </form>

            {urgencyError && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
                <p className="font-bold">
                  {urgencyError.isModelMissing ? 'Model Not Trained (HTTP 503)' : 'Prediction Error'}
                </p>
                <p>{urgencyError.message}</p>
                {urgencyError.hint && <p className="font-mono text-[11px] opacity-90">{urgencyError.hint}</p>}
              </div>
            )}

            {urgencyResult && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0F172A]">Predicted Urgency</span>
                  <span className="px-3 py-1 rounded-full bg-[#CCFBF1] text-[#0F766E] font-bold text-xs">
                    {urgencyResult.predicted_urgency_level}
                    {urgencyResult.confidence != null && ` (${(urgencyResult.confidence * 100).toFixed(1)}%)`}
                  </span>
                </div>
                {urgencyResult.factors_used && (
                  <p className="text-xs text-[#64748B]">
                    Inputs: {urgencyResult.factors_used.issue_type} · {urgencyResult.factors_used.area_name} ·{' '}
                    {urgencyResult.factors_used.people_affected} people · Vulnerable: {urgencyResult.factors_used.vulnerable_group}
                  </p>
                )}
                {urgencyResult.top_contributing_factors?.length > 0 && (
                  <div className="text-xs text-[#0F172A] space-y-1">
                    <p className="font-semibold">Key factors behind this result:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#526761]">
                      {urgencyResult.top_contributing_factors.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="text-[11px] text-[#64748B]">{urgencyResult.disclaimer}</p>
              </div>
            )}
          </section>

          {/* B. Community Report Classification */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#CCFBF1] text-[#0F766E]">
                <FileSearch size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">2. Check Type of Help Needed</h2>
                <p className="text-xs text-[#64748B]">Paste a description to verify it matches the chosen category</p>
              </div>
            </div>

            {selectableReports.length > 0 && (
              <label className="block text-xs font-medium text-[#64748B]">
                Load description from report (optional)
                <select
                  defaultValue=""
                  onChange={(e) => applyReportToClassify(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                >
                  <option value="">-- Select a report --</option>
                  {selectableReports.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.id} · {r.description || `${r.issue} in ${r.area}`}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <form onSubmit={handleClassifySubmit} className="space-y-3">
              <label className="block text-xs font-medium text-[#64748B]">
                Report Description
                <textarea
                  rows={3}
                  required
                  minLength={3}
                  placeholder="e.g., Medical issue reported in Ahmedabad"
                  value={classifyForm.description}
                  onChange={(e) => setClassifyForm({ ...classifyForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                />
              </label>
              <label className="block text-xs font-medium text-[#64748B]">
                Reported Issue Type (for mismatch check)
                <select
                  value={classifyForm.reported_issue_type}
                  onChange={(e) => setClassifyForm({ ...classifyForm, reported_issue_type: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
                >
                  {ISSUE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                disabled={classifyLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {classifyLoading && <Loader2 size={15} className="animate-spin" />}
                Classify &amp; Check Mismatch
              </button>
            </form>

            {classifyError && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
                <p className="font-bold">
                  {classifyError.isModelMissing ? 'Model Not Trained (HTTP 503)' : 'Classification Error'}
                </p>
                <p>{classifyError.message}</p>
                {classifyError.hint && <p className="font-mono text-[11px] opacity-90">{classifyError.hint}</p>}
              </div>
            )}

            {classifyResult && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0F172A]">Predicted Category</span>
                  <span className="px-3 py-1 rounded-full bg-[#CCFBF1] text-[#0F766E] font-bold text-xs">
                    {classifyResult.predicted_category}
                    {classifyResult.confidence != null && ` (${(classifyResult.confidence * 100).toFixed(1)}%)`}
                  </span>
                </div>
                <p
                  className={`text-xs font-semibold ${
                    classifyResult.mismatch_detected ? 'text-[#DC2626]' : 'text-[#16A34A]'
                  }`}
                >
                  {classifyResult.mismatch_detected ? 'Mismatch Detected: ' : 'Verified: '}
                  {classifyResult.mismatch_reason}
                </p>
                <p className="text-[11px] text-[#64748B]">{classifyResult.disclaimer}</p>
              </div>
            )}
          </section>
        </div>

        {/* C. Smart Volunteer Matching */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-[#16A34A]">
                <Users size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">3. Find the Best Volunteers</h2>
                <p className="text-xs text-[#64748B]">Pick the skill and city to see who is available and best suited</p>
              </div>
            </div>
            {selectableReports.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => applyReportToMatch(e.target.value)}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] max-w-xs"
              >
                <option value="">Pre-fill from report...</option>
                {selectableReports.map((r) => (
                  <option key={r.id} value={r.id}>
                    #{r.id} · {r.issue || r.issue_type} in {r.area || r.city}
                  </option>
                ))}
              </select>
            )}
          </div>

          <form onSubmit={handleMatchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <label className="text-xs font-medium text-[#64748B]">
              Required Skill / Task
              <select
                value={matchForm.required_skill}
                onChange={(e) => setMatchForm({ ...matchForm, required_skill: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
              >
                {['Medical', 'Food', 'Water', 'Rescue', 'Education'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#64748B]">
              City
              <select
                value={matchForm.location}
                onChange={(e) => setMatchForm({ ...matchForm, location: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#64748B]">
              Min Hours / Day
              <input
                type="number"
                min={0}
                max={24}
                value={matchForm.min_hours_needed}
                onChange={(e) => setMatchForm({ ...matchForm, min_hours_needed: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
              />
            </label>
            <label className="text-xs font-medium text-[#64748B]">
              Top Results
              <input
                type="number"
                min={1}
                max={20}
                value={matchForm.top_k}
                onChange={(e) => setMatchForm({ ...matchForm, top_k: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
              />
            </label>
            <button
              type="submit"
              disabled={matchLoading}
              className="py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {matchLoading && <Loader2 size={15} className="animate-spin" />}
              Find Best Matches
            </button>
          </form>

          {matchError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] text-xs">
              {matchError.message}
            </div>
          )}

          {!matchResult && !matchLoading && (
            <p className="text-xs text-[#64748B]">
              Select skill, city, and hours above, then click &ldquo;Find Best Matches&rdquo; to rank volunteers.
            </p>
          )}

          {matchResult && (
            <div className="space-y-3">
              <p className="text-xs text-[#64748B]">
                Evaluated <span className="font-semibold text-[#0F172A]">{matchResult.total_evaluated}</span> available volunteers.
              </p>
              {matchResult.matches.length === 0 ? (
                <p className="text-sm text-[#64748B]">No matching volunteers found.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matchResult.matches.map((m, idx) => (
                    <div key={m.volunteer_id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#0F172A]">
                          #{idx + 1} Volunteer {m.volunteer_id}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#CCFBF1] text-[#0F766E] text-xs font-bold">
                          Score {m.match_score}/100
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {m.skill} · {m.location} · {m.available_hours_per_day}h/day · {m.transport} · Rating {m.rating_reliability}/5
                      </p>
                      <ul className="text-xs text-[#0F172A] list-disc pl-4 space-y-0.5">
                        {m.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                      {m.missing_skills?.length > 0 && (
                        <p className="text-[11px] text-[#D97706] font-medium">
                          Missing skill: {m.missing_skills.join(', ')}
                        </p>
                      )}
                      {m.conflicts_or_warnings?.length > 0 && (
                        <p className="text-[11px] text-[#DC2626]">
                          {m.conflicts_or_warnings.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Row 3: Resource Allocation & AI Assistant */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* D. Smart Resource Allocation */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#CCFBF1] text-[#0F766E]">
                  <Package size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">4. Distribute Resources</h2>
                  <p className="text-xs text-[#64748B]">Compare available supplies against local needs</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={resourceFilter.city_filter}
                  onChange={(e) => {
                    const next = { ...resourceFilter, city_filter: e.target.value };
                    setResourceFilter(next);
                    fetchResources(next);
                  }}
                  className="rounded-xl border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#0F172A] bg-white"
                >
                  <option value="">All Cities</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={resourceFilter.category_filter}
                  onChange={(e) => {
                    const next = { ...resourceFilter, category_filter: e.target.value };
                    setResourceFilter(next);
                    fetchResources(next);
                  }}
                  className="rounded-xl border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#0F172A] bg-white"
                >
                  <option value="">All Categories</option>
                  {ISSUE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {resourceLoading && (
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <Loader2 size={14} className="animate-spin text-[#0F766E]" /> Calculating sample resource estimates...
              </div>
            )}

            {resourceError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] text-xs">
                {resourceError.message}
              </div>
            )}

            {resourceResult && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                    <p className="text-[11px] font-semibold text-[#DC2626]">Shortages</p>
                    <p className="text-xl font-bold text-[#DC2626]">{resourceResult.summary.shortages}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-[11px] font-semibold text-[#D97706]">Low Buffer</p>
                    <p className="text-xl font-bold text-[#D97706]">{resourceResult.summary.low_buffer}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[11px] font-semibold text-[#16A34A]">Adequate</p>
                    <p className="text-xl font-bold text-[#16A34A]">{resourceResult.summary.adequate}</p>
                  </div>
                </div>

                {chartData.length > 0 && (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Available" fill="#0F766E" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Demand" fill="#D97706" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="overflow-x-auto max-h-64 overflow-y-auto border border-[#E2E8F0] rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F8FAFC] text-[#64748B] sticky top-0 border-b border-[#E2E8F0]">
                      <tr>
                        <th className="p-2.5">City</th>
                        <th className="p-2.5">Resource</th>
                        <th className="p-2.5">Avail</th>
                        <th className="p-2.5">Demand</th>
                        <th className="p-2.5">Ratio</th>
                        <th className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resourceResult.allocations.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-[#64748B]">
                            No matching city/category records found.
                          </td>
                        </tr>
                      ) : (
                        resourceResult.allocations.map((row) => (
                          <tr key={`${row.city}-${row.category}`} className="border-t border-[#E2E8F0]">
                            <td className="p-2.5 font-medium text-[#0F172A]">{row.city}</td>
                            <td className="p-2.5 text-[#64748B]">{row.resource_type}</td>
                            <td className="p-2.5">{row.available_units}</td>
                            <td className="p-2.5">{row.estimated_demand_units}</td>
                            <td className="p-2.5">{row.coverage_ratio}x</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold ${
                                  row.status === 'Shortage'
                                    ? 'bg-red-50 text-[#DC2626]'
                                    : row.status === 'Low Buffer'
                                    ? 'bg-amber-50 text-[#D97706]'
                                    : 'bg-emerald-50 text-[#16A34A]'
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-[#64748B]">{resourceResult.forecasting_disclaimer}</p>
              </>
            )}
          </section>

          {/* E. AI NGO Assistant */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#CCFBF1] text-[#0F766E]">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">5. Ask the Helper</h2>
                    <p className="text-xs text-[#64748B]">Ask simple questions about requests, volunteers, or supplies</p>
                  </div>
                </div>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setChatError(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#DC2626] hover:border-red-200 transition-colors"
                  >
                    <Trash2 size={13} /> Clear
                  </button>
                )}
              </div>

              {/* Quick Prompt Suggestions */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => sendAssistantMessage(q)}
                    className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] hover:border-[#0F766E] hover:bg-[#CCFBF1]/40 transition-colors disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="h-72 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-3">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#64748B] text-center mt-24">
                    Ask a question or pick a quick prompt to explore the bundled demo dataset.
                  </p>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl text-xs space-y-1.5 max-w-[92%] whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'ml-auto bg-[#0F766E] text-white'
                          : 'bg-white border border-[#E2E8F0] text-[#0F172A]'
                      }`}
                    >
                      <p>{msg.text}</p>
                      {msg.provider && (
                        <p className="text-[10px] text-[#64748B] pt-1 border-t border-[#E2E8F0]">
                          Provider: {msg.provider}
                          {msg.sources?.length > 0 ? ` · Sources: ${msg.sources.join(', ')}` : ''}
                        </p>
                      )}
                    </div>
                  ))
                )}
                {chatLoading && (
                  <div className="inline-flex items-center gap-1.5 text-xs text-[#0F766E] font-medium">
                    <Loader2 size={13} className="animate-spin" /> Checking sample data...
                  </div>
                )}
              </div>

              {chatError && (
                <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {chatError}
                </p>
              )}
            </div>

            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about reports, volunteers, or resources..."
                className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0F766E]"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Send size={15} /> Send
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AIInsightsPage;
