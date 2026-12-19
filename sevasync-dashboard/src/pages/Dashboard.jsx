import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Activity,
  Users,
  Package,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  MapPin,
  Clock,
  CheckCircle2,
  HeartHandshake,
  Plus,
  Loader2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import PageContainer from '../components/PageContainer.jsx';

const STATUS_LABELS = {
  Pending: 'Not Started',
  Assigned: 'Person Assigned',
  'In Progress': 'Currently Working',
  Resolved: 'Finished',
  Completed: 'Finished',
};

const Dashboard = ({
  reports = [],
  volunteers = [],
  resources = [],
  ngos = [],
  isLoading = false,
}) => {
  const navigate = useNavigate();

  // All statistics are derived from the bundled public demo dataset.
  const stats = useMemo(() => {
    const helpRequests = reports.length;
    const finishedCount = reports.filter((r) => {
      const s = String(r.status || '').toLowerCase();
      return s === 'resolved' || s === 'completed';
    }).length;
    const activeWork = helpRequests - finishedCount;
    const volunteersReady = volunteers.length;
    const suppliesAvailable = resources.reduce(
      (sum, r) => sum + (Number(r.quantity) || 0),
      0
    );
    const urgentNeeds = reports.filter((r) => {
      const u = String(r.urgency || '').toLowerCase();
      return u === 'high' || u === 'critical';
    }).length;
    const completionPct = helpRequests > 0 ? Math.round((finishedCount / helpRequests) * 100) : 0;

    return {
      helpRequests,
      activeWork,
      volunteersReady,
      suppliesAvailable,
      urgentNeeds,
      finishedCount,
      completionPct,
    };
  }, [reports, volunteers, resources]);

  const statCards = [
    {
      label: 'Sample Help Requests',
      value: stats.helpRequests.toLocaleString(),
      sub: 'Bundled demo records',
      icon: FileText,
      accent: 'bg-[#D1FAE5] text-[#073F36]',
      path: '/reports',
    },
    {
      label: 'Active Work',
      value: stats.activeWork.toLocaleString(),
      sub: 'Sample work status',
      icon: Activity,
      accent: 'bg-[#ECFDF5] text-[#0F766E]',
      path: '/tasks',
    },
    {
      label: 'Volunteers Ready',
      value: stats.volunteersReady.toLocaleString(),
      sub: 'Sample volunteer profiles',
      icon: Users,
      accent: 'bg-emerald-50 text-[#16A34A]',
      path: '/volunteers',
    },
    {
      label: 'Supplies Available',
      value: stats.suppliesAvailable.toLocaleString(),
      sub: `${resources.length} sample supply batches`,
      icon: Package,
      accent: 'bg-[#D1FAE5] text-[#064E45]',
      path: '/resources',
    },
    {
      label: 'Urgent Needs',
      value: stats.urgentNeeds.toLocaleString(),
      sub: 'Sample records marked urgent',
      icon: AlertTriangle,
      accent: 'bg-red-50 text-[#DC2626]',
      path: '/reports',
    },
  ];

  // Real Mission Overview chart data by help category
  const missionChartData = useMemo(() => {
    const map = {};
    reports.forEach((r) => {
      const cat = String(r.issue || r.issue_type || 'Other').trim() || 'Other';
      if (!map[cat]) map[cat] = { name: cat, requests: 0, finished: 0 };
      map[cat].requests += 1;
      const st = String(r.status || '').toLowerCase();
      if (st === 'resolved' || st === 'completed') {
        map[cat].finished += 1;
      }
    });
    return Object.values(map).sort((a, b) => b.requests - a.requests);
  }, [reports]);

  const recentReports = useMemo(() => reports.slice(0, 5), [reports]);
  const recentVolunteers = useMemo(() => volunteers.slice(0, 3), [volunteers]);

  return (
    <PageContainer>
        {/* 1. Welcome Banner */}
        <section className="bg-gradient-to-r from-[#E8F0EA] via-white to-[#E8F0EA]/60 rounded-2xl border border-[#E5E9E5] shadow-sm p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F0EA] text-[#174D3A] text-xs font-semibold">
              <HeartHandshake size={14} /> Public demo · sample data
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
              Community Response Overview
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Sample snapshot: <strong className="text-[#174D3A]">{stats.urgentNeeds} urgent requests</strong>,{' '}
              <strong className="text-[#174D3A]">{stats.volunteersReady} volunteer records</strong>, and{' '}
              <strong className="text-[#174D3A]">{ngos.length} sample partner organizations</strong>.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => navigate('/tasks')}
                className="px-4 py-2.5 rounded-xl bg-[#174D3A] hover:bg-[#2F7657] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
              >
                <Plus size={16} /> Manage Work
              </button>
              <button
                onClick={() => navigate('/reports')}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#E8F0EA] text-[#174D3A] border border-[#E5E9E5] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                View Help Requests <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E9E5] p-4 flex items-center gap-4 shrink-0 shadow-sm">
            <div className="w-14 h-14 rounded-xl bg-[#174D3A] text-[#E8F0EA] flex items-center justify-center shrink-0">
              <HeartHandshake size={28} />
            </div>
            <div className="space-y-0.5 text-xs text-[#1E293B]">
              <p className="font-bold text-[#2F7657] uppercase tracking-wider">Simple 4-Step Flow</p>
              <p>1. Receive Help Request</p>
              <p>2. Assign a Volunteer</p>
              <p>3. Complete &amp; Mark Finished</p>
            </div>
          </div>
        </section>

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-[#64748B] px-1">
            <Loader2 size={14} className="animate-spin text-[#174D3A]" />
            Loading bundled sample data...
          </div>
        )}

        {/* 2–6. Five Balanced Statistics Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {statCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => navigate(card.path)}
              className="text-left bg-white rounded-2xl border border-[#E5E9E5] shadow-sm hover:shadow-md hover:border-[#2F7657]/40 transition-all p-5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-semibold text-[#64748B]">{card.label}</span>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.accent}`}>
                  <card.icon size={19} />
                </div>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">{card.value}</p>
                <p className="text-xs text-[#64748B] mt-0.5">{card.sub}</p>
              </div>
            </button>
          ))}
        </section>

        {/* 7, 8 & 9. Mission Overview + Recent Activities + Smart Helper */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 7. Mission Overview with Well-Proportioned Chart */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1E293B]">Mission Overview</h2>
                  <p className="text-xs text-[#64748B]">
                    Help requests by category ({stats.finishedCount} of {stats.helpRequests} finished)
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#E8F0EA] text-xs font-bold text-[#174D3A] w-fit">
                  {stats.completionPct}% Finished
                </span>
              </div>

              <div className="h-2.5 w-full bg-[#E8F0EA] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2F7657] rounded-full transition-all"
                  style={{ width: `${stats.completionPct}%` }}
                />
              </div>
            </div>

            {missionChartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center rounded-xl border border-dashed border-[#E5E9E5] bg-[#F7F8F6] text-xs text-[#64748B]">
                No help request data available yet.
              </div>
            ) : (
              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={missionChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E5" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="requests" name="Help Requests" fill="#174D3A" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="finished" name="Finished" fill="#2F7657" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Right Column: 8. Recent Activities & 9. Smart Helper */}
          <div className="lg:col-span-5 space-y-5">
            <section className="bg-[#174D3A] text-white rounded-2xl p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#2F7657] flex items-center justify-center">
                  <Sparkles size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold">Smart Helper</h2>
                  <p className="text-xs text-[#E8F0EA]/80">Illustrative suggestions from sample data</p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#E8F0EA]/90 leading-relaxed">
                Check request urgency, match nearby volunteers, or ask supply questions in plain English.
              </p>
              <button
                onClick={() => navigate('/ai-insights')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#E8F0EA] hover:bg-white text-[#174D3A] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Open Smart Helper <ArrowRight size={15} />
              </button>
            </section>

            <section className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1E293B]">Recent Activities</h2>
                <button
                  onClick={() => navigate('/reports')}
                  className="text-xs font-semibold text-[#174D3A] hover:underline"
                >
                  See all
                </button>
              </div>

              {recentReports.length === 0 && recentVolunteers.length === 0 ? (
                <p className="text-xs text-[#64748B]">No recent activity recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {recentReports.map((r, idx) => (
                    <div
                      key={r.id || idx}
                      className="p-3 rounded-xl bg-[#F7F8F6] border border-[#E5E9E5] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[#1E293B] truncate">
                          {r.issue || r.issue_type || 'Community Help'} — {r.area || r.city || 'Unspecified'}
                        </p>
                        <p className="text-[11px] text-[#64748B] inline-flex items-center gap-2 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} /> {r.area || r.city || 'N/A'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} /> {STATUS_LABELS[r.status] || r.status || 'Not Started'}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                          r.urgency === 'High' || r.urgency === 'Critical'
                            ? 'bg-red-50 text-[#DC2626]'
                            : 'bg-[#E8F0EA] text-[#174D3A]'
                        }`}
                      >
                        {r.urgency === 'High' || r.urgency === 'Critical' ? 'Urgent' : r.urgency || 'Normal'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* 10. Quick Actions Section at the Bottom */}
        <section className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-5 sm:p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <h2 className="text-base font-bold text-[#1E293B]">Quick Actions</h2>
            <p className="text-xs text-[#64748B]">Jump straight to common everyday tasks</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Add New Work', path: '/tasks', icon: Plus, primary: true },
              { label: 'View Help Requests', path: '/reports', icon: FileText },
              { label: 'Manage Volunteers', path: '/volunteers', icon: Users },
              { label: 'Distribute Resources', path: '/resources', icon: Package },
              { label: 'Ask Smart Helper', path: '/ai-insights', icon: Sparkles },
            ].map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.path)}
                className={`p-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                  action.primary
                    ? 'bg-[#174D3A] hover:bg-[#2F7657] text-white shadow-sm'
                    : 'bg-[#E8F0EA] hover:bg-[#d8e6dc] text-[#174D3A]'
                }`}
              >
                <action.icon size={17} />
                {action.label}
              </button>
            ))}
          </div>
        </section>
    </PageContainer>
  );
};

export default Dashboard;
