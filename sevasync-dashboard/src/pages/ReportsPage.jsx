import React, { useState, useMemo } from 'react';
import ReportTable from '../components/ReportTable.jsx';
import ReportModal from '../components/ReportModal.jsx';
import {
  Search,
  Filter as FilterIcon,
  AlertCircle,
  CheckCircle2,
  Inbox,
  Download,
  Plus,
  Activity,
  MapPin,
  Users,
  X,
  Loader2,
} from 'lucide-react';
import { reportService } from '../services/api';
import { optimisticUpdate } from '../utils/statusUpdater';
import PageContainer, { PageHeader } from '../components/PageContainer.jsx';

const URGENCY_BADGE = {
  Critical: 'bg-red-50 text-[#DC2626] border-red-200',
  High: 'bg-red-50 text-[#DC2626] border-red-200',
  Medium: 'bg-amber-50 text-[#D97706] border-amber-200',
  Low: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
};

const ReportsPage = ({ reports = [], setReports, isLoading = false, cityCoordinates = {} }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const handleAddReport = async (newReport) => {
    setActionError(null);
    try {
      const payload = {
        ngo_name: 'SevaSync AI Hub',
        area: newReport.area,
        city: newReport.city || 'Vadodara',
        issue_type: newReport.issue,
        description: newReport.description,
        people_affected: parseInt(newReport.people, 10) || 1,
        resource_needed:
          newReport.issue === 'Food'
            ? 'Ration Packs'
            : newReport.issue === 'Water'
            ? 'Water Tanker'
            : newReport.issue === 'Medical'
            ? 'Ambulance'
            : newReport.issue === 'Shelter'
            ? 'Tents'
            : 'Field Agents',
        lat:
          parseFloat(newReport.lat) ||
          cityCoordinates[newReport.area]?.[0] ||
          22.3 + Math.random() * 0.1,
        lng:
          parseFloat(newReport.lng) ||
          cityCoordinates[newReport.area]?.[1] ||
          73.2 + Math.random() * 0.1,
      };

      const response = await reportService.create(payload);
      if (response.data) {
        setReports((prev) => [response.data, ...prev]);
        setIsModalOpen(false);
      }
    } catch (error) {
      console.error('Error creating report:', error);
      setActionError('Backend unavailable — saved report locally in session.');
      const localReport = {
        id: Math.floor(Math.random() * 9000) + 1000,
        area: newReport.area,
        issue: newReport.issue,
        description: newReport.description,
        people: newReport.people,
        urgency: newReport.urgency || 'Medium',
        status: 'Pending',
        timestamp: new Date().toISOString(),
      };
      setReports((prev) => [localReport, ...prev]);
      setIsModalOpen(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    await optimisticUpdate(
      () => reportService.updateStatus(id, status),
      setReports,
      (prev) => prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    if (selectedReport?.id === id) {
      setSelectedReport((prev) => (prev ? { ...prev, status } : null));
    }
  };

  const handleDelete = async (id) => {
    await optimisticUpdate(
      () => reportService.delete(id),
      setReports,
      (prev) => prev.filter((r) => r.id !== id)
    );
    if (selectedReport?.id === id) setSelectedReport(null);
  };

  const availableAreas = useMemo(() => {
    const fromReports = reports.map((r) => r.area || r.city).filter(Boolean);
    return Array.from(new Set([...Object.keys(cityCoordinates), ...fromReports])).sort();
  }, [reports, cityCoordinates]);

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (reports || []).filter((r) => {
      const area = (r.area || r.city || '').toLowerCase();
      const issue = (r.issue || r.issue_type || '').toLowerCase();
      const desc = (r.description || '').toLowerCase();
      const idStr = String(r.id || '').toLowerCase();
      const matchSearch = !q || area.includes(q) || issue.includes(q) || desc.includes(q) || idStr.includes(q);
      const matchArea = areaFilter === 'All' || r.area === areaFilter || r.city === areaFilter;
      const matchUrgency = urgencyFilter === 'All' || r.urgency === urgencyFilter;
      const matchStatus = statusFilter === 'All' || r.status === statusFilter;
      return matchSearch && matchArea && matchUrgency && matchStatus;
    });
  }, [reports, searchTerm, areaFilter, urgencyFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = filteredReports.length;
    const critical = filteredReports.filter((r) => r.urgency === 'High' || r.urgency === 'Critical').length;
    const active = filteredReports.filter((r) => r.status === 'In Progress' || r.status === 'Assigned').length;
    const resolved = filteredReports.filter((r) => r.status === 'Resolved' || r.status === 'Completed').length;
    return { total, critical, active, resolved };
  }, [filteredReports]);

  const handleDownloadCSV = () => {
    if (!filteredReports || filteredReports.length === 0) {
      alert('No data available to download');
      return;
    }
    const headers = ['Report ID', 'Area', 'Issue Type', 'Urgency', 'Status', 'Timestamp'];
    const rows = filteredReports.map((r) => [
      r.id || '',
      r.area || r.city || '',
      r.issue || r.issue_type || '',
      r.urgency || '',
      r.status || '',
      r.timestamp || '',
    ]);
    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sevasync_reports_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <PageContainer>
        <PageHeader
          badge="Step 1 · Receive & Review"
          title="Help Requests"
          subtitle="Click any request row or #ID to read the full story, start working, or mark it as finished."
          actions={
            <>
              <button
                onClick={handleDownloadCSV}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F7F8F6] text-[#1E293B] border border-[#E5E9E5] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Download size={16} /> Save List
              </button>
              <button
                onClick={() => setIsModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-[#174D3A] hover:bg-[#2F7657] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Plus size={16} /> Add Help Request
              </button>
            </>
          }
        />

        {actionError && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="text-amber-700 font-bold">
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Requests Found', val: stats.total, icon: Inbox, accent: 'bg-[#CCFBF1] text-[#0F766E]' },
            { label: 'Needs Urgent Help', val: stats.critical, icon: AlertCircle, accent: 'bg-red-50 text-[#DC2626]' },
            { label: 'Currently Working', val: stats.active, icon: Activity, accent: 'bg-amber-50 text-[#D97706]' },
            { label: 'Finished', val: stats.resolved, icon: CheckCircle2, accent: 'bg-emerald-50 text-[#16A34A]' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#64748B]">{stat.label}</p>
                <p className="text-2xl font-bold text-[#0F172A] mt-1">{stat.val.toLocaleString()}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.accent}`}>
                <stat.icon size={20} />
              </div>
            </div>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Filters Sidebar */}
          <div className="xl:col-span-3 space-y-4">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <FilterIcon size={15} className="text-[#0F766E]" /> Filters
                </h2>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setAreaFilter('All');
                    setUrgencyFilter('All');
                    setStatusFilter('All');
                  }}
                  className="text-xs text-[#0F766E] font-semibold hover:underline"
                >
                  Reset
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Find a Request</label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    placeholder="City, help type, or #ID..."
                    className="w-full pl-9 pr-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] outline-none focus:bg-white focus:border-[#0F766E]"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Where?</label>
                <select
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] outline-none focus:bg-white focus:border-[#0F766E]"
                >
                  <option value="All">Anywhere</option>
                  {availableAreas.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">How Urgent?</label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { value: 'All', label: 'All' },
                    { value: 'High', label: 'Urgent' },
                    { value: 'Medium', label: 'Medium' },
                    { value: 'Low', label: 'Low' },
                  ].map((lvl) => (
                    <button
                      key={lvl.value}
                      onClick={() => setUrgencyFilter(lvl.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        urgencyFilter === lvl.value
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:text-[#0F172A]'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Progress</label>
                <div className="space-y-1.5">
                  {[
                    { value: 'All', label: 'Show All' },
                    { value: 'Pending', label: 'Not Started' },
                    { value: 'In Progress', label: 'Currently Working' },
                    { value: 'Resolved', label: 'Finished' },
                  ].map((stat) => (
                    <button
                      key={stat.value}
                      onClick={() => setStatusFilter(stat.value)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        statusFilter === stat.value
                          ? 'bg-[#CCFBF1] text-[#0F766E]'
                          : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      <span>{stat.label}</span>
                      {statusFilter === stat.value && <CheckCircle2 size={14} />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected Report Detail Card */}
            {selectedReport && (
              <div className="bg-white rounded-2xl border border-[#0F766E]/30 shadow-sm p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[#0F766E]">
                      Report #{selectedReport.id}
                    </span>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      {selectedReport.issue || selectedReport.issue_type || 'Assistance Request'}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedReport(null)}
                    className="p-1 rounded-lg text-[#64748B] hover:bg-[#F8FAFC]"
                    aria-label="Close report details"
                  >
                    <X size={15} />
                  </button>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {selectedReport.description || 'No description provided.'}
                </p>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]">
                    <MapPin size={11} /> {selectedReport.area || selectedReport.city || 'Unspecified'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]">
                    <Users size={11} /> {selectedReport.people || selectedReport.people_affected || 0} affected
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full border font-semibold ${
                      URGENCY_BADGE[selectedReport.urgency] || 'bg-slate-100 text-[#64748B] border-slate-200'
                    }`}
                  >
                    {selectedReport.urgency || 'Unknown'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Reports Table */}
          <div className="xl:col-span-9 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <p className="text-sm font-semibold text-[#0F172A]">
                {filteredReports.length} of {reports.length} requests — click any row to view details and update progress
              </p>
              {isLoading && <Loader2 size={16} className="animate-spin text-[#0F766E]" />}
            </div>

            {isLoading && reports.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#64748B] flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin text-[#0F766E]" /> Loading reports...
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#64748B]">
                No reports match your current search or filter criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <ReportTable
                  reports={filteredReports}
                  onReportClick={(r) => setSelectedReport(r)}
                  onUpdateStatus={handleUpdateStatus}
                  onDelete={handleDelete}
                />
              </div>
            )}
          </div>
        </div>
      <ReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleAddReport}
        initialLocation={null}
      />
    </PageContainer>
  );
};

export default ReportsPage;
