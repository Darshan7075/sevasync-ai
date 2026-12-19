import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Search,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Brain,
  Cpu,
  Workflow,
  PlayCircle,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ExternalLink,
  Layers,
  Info,
} from 'lucide-react';
import PageContainer, { PageHeader } from '../components/PageContainer.jsx';
import {
  PLATFORM_PILLARS,
  FEATURE_MODULES,
  AI_CAPABILITIES,
  WORKFLOW_STEPS,
  INTERACTIVE_SCENARIOS,
  ASSISTANT_EXAMPLES,
} from '../data/howItWorksData.js';

const CATEGORIES = ['All', 'Operations', 'People & Supplies', 'Smart Tools', 'Account'];

const STATUS_STYLES = {
  emerald: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  teal: 'bg-[#E8F0EA] text-[#174D3A] border-[#174D3A]/20',
  amber: 'bg-amber-50 text-[#D97706] border-amber-200',
  rose: 'bg-red-50 text-[#DC2626] border-red-200',
};

const HowItWorksPage = () => {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedFeatures, setExpandedFeatures] = useState(() => new Set(['dashboard']));
  const [expandedAI, setExpandedAI] = useState(() => new Set(['urgency-detection']));
  const [activeWorkflowId, setActiveWorkflowId] = useState(WORKFLOW_STEPS[0].id);
  const [activeScenarioId, setActiveScenarioId] = useState(INTERACTIVE_SCENARIOS[0].id);
  const [activeScenarioStep, setActiveScenarioStep] = useState(0);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredFeatures = useMemo(() => {
    return FEATURE_MODULES.filter((mod) => {
      const matchCat = selectedCategory === 'All' || mod.category === selectedCategory;
      if (!matchCat) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        mod.title,
        mod.summary,
        mod.whatIsIt,
        mod.howItWorks,
        mod.operationType,
        mod.backendApi,
        ...(mod.keywords || []),
        ...(mod.userActions || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [selectedCategory, normalizedQuery]);

  const filteredAI = useMemo(() => {
    if (!normalizedQuery) return AI_CAPABILITIES;
    return AI_CAPABILITIES.filter((cap) => {
      const haystack = [
        cap.title,
        cap.status,
        cap.problem,
        cap.modelOrLogic,
        cap.inputData,
        cap.output,
        cap.limitations,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const activeWorkflowStep = useMemo(
    () => WORKFLOW_STEPS.find((s) => s.id === activeWorkflowId) || WORKFLOW_STEPS[0],
    [activeWorkflowId]
  );

  const activeScenario = useMemo(
    () => INTERACTIVE_SCENARIOS.find((s) => s.id === activeScenarioId) || INTERACTIVE_SCENARIOS[0],
    [activeScenarioId]
  );

  const toggleFeature = (id) => {
    setExpandedFeatures((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAI = (id) => {
    setExpandedAI((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedFeatures(new Set(filteredFeatures.map((f) => f.id)));
    setExpandedAI(new Set(filteredAI.map((a) => a.id)));
  };

  const collapseAll = () => {
    setExpandedFeatures(new Set());
    setExpandedAI(new Set());
  };

  const jumpToFeature = (id) => {
    setSelectedCategory('All');
    setSearchQuery('');
    setExpandedFeatures((prev) => new Set(prev).add(id));
    setTimeout(() => {
      const el = document.getElementById(`feature-${id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PageContainer>
      {/* Header */}
      <PageHeader
        badge={
          <>
            <BookOpen size={14} /> Product Learning Center
          </>
        }
        title="How SevaSync Works"
        subtitle="An interactive guide to every module, workflow, and AI/ML capability in SevaSync AI — written from the actual implementation."
        actions={
          <>
            <button
              onClick={expandAll}
              className="px-3.5 py-2 rounded-xl border border-[#E5E9E5] bg-white hover:bg-[#F7F8F6] text-xs font-semibold text-[#1E293B] transition-colors"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="px-3.5 py-2 rounded-xl border border-[#E5E9E5] bg-white hover:bg-[#F7F8F6] text-xs font-semibold text-[#1E293B] transition-colors"
            >
              Collapse All
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-xl bg-[#174D3A] hover:bg-[#2F7657] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
          </>
        }
      />

      {/* Search & Quick Section Navigation */}
      <section className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search features, AI models, endpoints, or keywords (e.g., 100-unit, blood, Gemini, volunteer)..."
              className="w-full py-2.5 pl-10 pr-4 bg-[#F7F8F6] border border-[#E5E9E5] rounded-xl text-sm text-[#1E293B] outline-none focus:bg-white focus:border-[#174D3A]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'section-welcome', label: 'Welcome' },
              { id: 'section-features', label: 'Feature Explorer' },
              { id: 'section-ai', label: 'AI & ML Center' },
              { id: 'section-workflow', label: 'Full Workflow' },
              { id: 'section-examples', label: 'See It in Action' },
            ].map((nav) => (
              <button
                key={nav.id}
                onClick={() => scrollToSection(nav.id)}
                className="px-3 py-2 rounded-xl bg-[#E8F0EA] hover:bg-[#174D3A] text-[#174D3A] hover:text-white text-xs font-semibold transition-colors"
              >
                {nav.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section A: Welcome to SevaSync AI */}
      <section
        id="section-welcome"
        className="bg-gradient-to-r from-[#E8F0EA] via-white to-[#E8F0EA]/60 rounded-2xl border border-[#E5E9E5] shadow-sm p-6 space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#174D3A] text-white text-xs font-semibold">
              <ShieldCheck size={14} /> Platform Overview
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Welcome to SevaSync AI
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              <strong>SevaSync AI</strong> is a community crisis coordination and resource management platform.
              It was created to solve a common emergency-response problem: help requests, volunteer availability,
              relief supplies, blood banks, and NGO directories often sit in disconnected spreadsheets.
            </p>
            <p className="text-sm text-[#475569] leading-relaxed">
              Coordinators and administrators use SevaSync AI to prioritize incoming requests, spot low inventory
              before hubs run dry, discover compatible volunteers and partner NGOs, and keep teams updated in one place.
            </p>
          </div>
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E9E5] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1E293B]">Who Uses SevaSync AI?</h3>
            <ul className="space-y-2 text-xs text-[#475569]">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={15} className="text-[#16A34A] shrink-0 mt-0.5" />
                <span><strong>Administrators & Coordinators:</strong> Review requests, assign tasks, manage stock, and approve admin accounts.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={15} className="text-[#16A34A] shrink-0 mt-0.5" />
                <span><strong>Field Volunteers:</strong> View assigned missions and update task progress.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={15} className="text-[#16A34A] shrink-0 mt-0.5" />
                <span><strong>NGOs & Medical Teams:</strong> Discovered via the Partner Directory and Blood Command Center.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Visual Platform Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLATFORM_PILLARS.map((pillar, idx) => (
            <button
              key={pillar.id}
              onClick={() => navigate(pillar.route)}
              className="text-left bg-white rounded-2xl border border-[#E5E9E5] p-4 hover:border-[#174D3A]/50 hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#174D3A] bg-[#E8F0EA] px-2.5 py-0.5 rounded-full">
                    Step {idx + 1}
                  </span>
                  <ArrowRight size={14} className="text-[#64748B]" />
                </div>
                <h3 className="text-sm font-bold text-[#1E293B] pt-1">{pillar.title}</h3>
                <p className="text-xs font-semibold text-[#174D3A]">{pillar.subtitle}</p>
                <p className="text-xs text-[#64748B] leading-relaxed">{pillar.description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section B: Complete Feature Explorer */}
      <section id="section-features" className="space-y-4">
        <div className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
              <Layers size={20} className="text-[#174D3A]" /> Complete Feature Explorer
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Click any module card to expand its 10-point technical and operational breakdown.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#174D3A] text-white'
                    : 'bg-[#F7F8F6] text-[#475569] hover:bg-[#E8F0EA] hover:text-[#174D3A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredFeatures.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#E5E9E5] p-10 text-center text-sm text-[#64748B]">
            No modules match "{searchQuery}". Try clearing your search or selecting "All".
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFeatures.map((mod) => {
              const isOpen = expandedFeatures.has(mod.id);
              return (
                <article
                  key={mod.id}
                  id={`feature-${mod.id}`}
                  className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm overflow-hidden transition-all"
                >
                  <button
                    onClick={() => toggleFeature(mod.id)}
                    className="w-full text-left p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F7F8F6]/60 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0EA] text-[#174D3A] text-[11px] font-semibold">
                          {mod.category}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F7F8F6] border border-[#E5E9E5] text-[#475569] text-[11px] font-semibold">
                          {mod.operationMode}
                        </span>
                        <span className="text-[11px] font-mono text-[#64748B]">{mod.route}</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#1E293B]">{mod.title}</h3>
                      <p className="text-sm text-[#64748B]">{mod.summary}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold text-[#174D3A]">
                        {isOpen ? 'Hide Details' : 'Explore Module'}
                      </span>
                      <div className="w-8 h-8 rounded-xl bg-[#E8F0EA] text-[#174D3A] flex items-center justify-center">
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#E5E9E5] p-5 sm:p-6 bg-[#F7F8F6]/40 space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InfoBlock label="1. What is this feature?" text={mod.whatIsIt} />
                        <InfoBlock label="2. Why do we need it?" text={mod.whyNeeded} />
                      </div>

                      <div className="bg-white rounded-xl border border-[#E5E9E5] p-4 space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#174D3A]">
                          3. What can users do here?
                        </h4>
                        <ul className="space-y-1.5 text-sm text-[#334155]">
                          {mod.userActions.map((act, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 size={15} className="text-[#16A34A] shrink-0 mt-1" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InfoBlock label="4. How does it work?" text={mod.howItWorks} />
                        <InfoBlock label="5. What happens when a user clicks an action?" text={mod.clickOutcome} />
                        <InfoBlock label="6. What information is required?" text={mod.requiredInfo} />
                        <InfoBlock label="7. What result does the system produce?" text={mod.systemResult} />
                        <InfoBlock label="8. AI, ML, Rules, or Manual?" text={mod.operationType} />
                        <InfoBlock label="9. Responsible Backend / API" text={mod.backendApi} mono />
                      </div>

                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
                        <AlertTriangle size={18} className="text-[#D97706] shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                            10. Limitations & Important Notes
                          </h4>
                          <p className="text-sm text-[#78350F] mt-1 leading-relaxed">{mod.limitations}</p>
                        </div>
                      </div>

                      {mod.id === 'smart-helper' && (
                        <div className="bg-white rounded-xl border border-[#E5E9E5] p-4 space-y-3">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#174D3A]">
                            Example Smart Helper Questions & Illustrative Outputs
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {ASSISTANT_EXAMPLES.map((ex, i) => (
                              <div key={i} className="rounded-xl bg-[#F7F8F6] border border-[#E5E9E5] p-3 space-y-1.5">
                                <span className="text-[10px] font-bold uppercase text-[#174D3A]">{ex.label}</span>
                                <p className="text-xs font-semibold text-[#1E293B]">"{ex.question}"</p>
                                <p className="text-xs text-[#64748B] leading-relaxed">{ex.answer}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#64748B]">Related:</span>
                          {(mod.relatedIds || []).map((relId) => {
                            const rel = FEATURE_MODULES.find((m) => m.id === relId);
                            if (!rel) return null;
                            return (
                              <button
                                key={relId}
                                onClick={() => jumpToFeature(relId)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E9E5] hover:border-[#174D3A] text-xs font-semibold text-[#174D3A] transition-colors"
                              >
                                {rel.title}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          onClick={() => navigate(mod.route)}
                          className="px-3.5 py-2 rounded-xl bg-[#174D3A] hover:bg-[#2F7657] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          Open {mod.title.split(' (')[0]} <ExternalLink size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section C: Dedicated AI & ML Learning Center */}
      <section id="section-ai" className="space-y-4">
        <div className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-5 sm:p-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
                <Brain size={20} className="text-[#174D3A]" /> Dedicated AI & ML Learning Center
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Honest breakdown of every intelligent capability: what uses trained ML models, what uses deterministic rules, and what is simulated or unavailable.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#16A34A] border border-emerald-200">Live ML</span>
              <span className="px-2.5 py-1 rounded-full bg-[#E8F0EA] text-[#174D3A] border border-[#174D3A]/20">Rule-Based</span>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-[#D97706] border border-amber-200">Not Available</span>
              <span className="px-2.5 py-1 rounded-full bg-red-50 text-[#DC2626] border border-red-200">Simulated / UI-Only</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {filteredAI.map((cap) => {
            const isOpen = expandedAI.has(cap.id);
            const badgeClass = STATUS_STYLES[cap.statusTone] || STATUS_STYLES.teal;
            return (
              <div
                key={cap.id}
                className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm overflow-hidden"
              >
                <button
                  onClick={() => toggleAI(cap.id)}
                  className="w-full text-left p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F7F8F6]/60 transition-colors"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`px-3 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}>
                        {cap.status}
                      </span>
                      <span className="text-xs text-[#64748B]">{cap.location}</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#1E293B]">{cap.title}</h3>
                    <p className="text-sm text-[#475569]">{cap.problem}</p>

                    {/* Pipeline Diagram */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      {cap.pipeline.map((step, i) => (
                        <React.Fragment key={i}>
                          <span className="px-2.5 py-1 rounded-lg bg-[#F7F8F6] border border-[#E5E9E5] text-[11px] font-semibold text-[#1E293B]">
                            {step}
                          </span>
                          {i < cap.pipeline.length - 1 && (
                            <ArrowRight size={13} className="text-[#174D3A] shrink-0" />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[#174D3A]">
                      {isOpen ? 'Hide Details' : 'Inspect Logic'}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-[#E8F0EA] text-[#174D3A] flex items-center justify-center">
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#E5E9E5] p-5 sm:p-6 bg-[#F7F8F6]/40 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InfoBlock label="Data Received (Input)" text={cap.inputData} />
                    <InfoBlock label="How Processing Happens" text={cap.processing} />
                    <InfoBlock label="Model or Algorithm Used" text={cap.modelOrLogic} />
                    <InfoBlock label="Output Produced" text={cap.output} />
                    <InfoBlock label="Where Result Is Displayed" text={cap.whereDisplayed} />
                    <InfoBlock label="Requires User Approval?" text={cap.requiresApproval} />
                    <InfoBlock label="If Model / Service Fails" text={cap.failureBehavior} />
                    <InfoBlock label="Known Limitations" text={cap.limitations} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section D: Complete SevaSync Workflow */}
      <section id="section-workflow" className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Workflow size={20} className="text-[#174D3A]" /> Complete SevaSync Workflow
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Click any stage below to see who performs it, what data is used, and whether it is automated or requires administrator approval.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
          {WORKFLOW_STEPS.map((step) => {
            const selected = step.id === activeWorkflowId;
            return (
              <button
                key={step.id}
                onClick={() => setActiveWorkflowId(step.id)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  selected
                    ? 'bg-[#174D3A] text-white border-[#174D3A] shadow-sm'
                    : 'bg-[#F7F8F6] text-[#1E293B] border-[#E5E9E5] hover:border-[#174D3A]/50'
                }`}
              >
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full w-fit ${
                    selected ? 'bg-white/20 text-white' : 'bg-[#E8F0EA] text-[#174D3A]'
                  }`}
                >
                  Step {step.step}
                </span>
                <span className="text-xs font-bold leading-snug">{step.title}</span>
              </button>
            );
          })}
        </div>

        {/* Active Step Detail Panel */}
        <div className="rounded-2xl border border-[#E5E9E5] bg-[#F7F8F6] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-[#174D3A] uppercase tracking-wider">
                Step {activeWorkflowStep.step} of {WORKFLOW_STEPS.length}
              </span>
              <h3 className="text-lg font-bold text-[#1E293B]">{activeWorkflowStep.title}</h3>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E8F0EA] text-[#174D3A] text-xs font-semibold">
              {activeWorkflowStep.mode}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoBlock label="What happens here?" text={activeWorkflowStep.happensHere} />
            <InfoBlock label="Who performs this action?" text={activeWorkflowStep.whoPerforms} />
            <InfoBlock label="What information is used?" text={activeWorkflowStep.infoUsed} />
            <InfoBlock label="What does the system do?" text={activeWorkflowStep.systemDoes} />
            <InfoBlock label="What happens next?" text={activeWorkflowStep.whatNext} />
          </div>
        </div>
      </section>

      {/* Section E: Interactive Example Mode */}
      <section id="section-examples" className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
              <PlayCircle size={20} className="text-[#174D3A]" /> See SevaSync in Action
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Educational walkthroughs showing how inputs move through SevaSync modules (illustrative scenarios, not live data).
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F0EA] text-[#174D3A] text-xs font-semibold">
            <Info size={13} /> Educational Mode
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {INTERACTIVE_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                setActiveScenarioId(sc.id);
                setActiveScenarioStep(0);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                sc.id === activeScenarioId
                  ? 'bg-[#174D3A] text-white'
                  : 'bg-[#F7F8F6] text-[#475569] hover:bg-[#E8F0EA] hover:text-[#174D3A]'
              }`}
            >
              {sc.title}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E5E9E5] bg-[#F7F8F6] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold text-[#174D3A] uppercase tracking-wider">
                {activeScenario.tag}
              </span>
              <h3 className="text-lg font-bold text-[#1E293B]">{activeScenario.title}</h3>
              <p className="text-xs text-[#64748B] mt-0.5">{activeScenario.summary}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeScenario.steps.map((st, idx) => {
              const isSelected = idx === activeScenarioStep;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveScenarioStep(idx)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-white border-[#174D3A] shadow-sm ring-2 ring-[#174D3A]/15'
                      : 'bg-white/70 border-[#E5E9E5] hover:border-[#174D3A]/40'
                  }`}
                >
                  <p className="text-xs font-bold text-[#174D3A]">{st.stage}</p>
                  <p className="text-[11px] text-[#64748B] mt-1">{st.actor}</p>
                </button>
              );
            })}
          </div>

          {activeScenario.steps[activeScenarioStep] && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="bg-white rounded-xl border border-[#E5E9E5] p-4 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Scenario Input & Action
                </span>
                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {activeScenario.steps[activeScenarioStep].input}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-[#174D3A]/30 p-4 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#174D3A]">
                  System Response & Outcome
                </span>
                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {activeScenario.steps[activeScenarioStep].output}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageContainer>
  );
};

const InfoBlock = ({ label, text, mono = false }) => (
  <div className="bg-white rounded-xl border border-[#E5E9E5] p-4 space-y-1.5">
    <h4 className="text-xs font-bold uppercase tracking-wider text-[#174D3A]">{label}</h4>
    <p className={`text-sm text-[#334155] leading-relaxed ${mono ? 'font-mono text-xs' : ''}`}>
      {text}
    </p>
  </div>
);

export default HowItWorksPage;
