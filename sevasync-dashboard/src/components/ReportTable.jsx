import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Trash2,
  CheckCircle2,
  RefreshCcw,
  Sparkles,
} from 'lucide-react';

const STATUS_LABELS = {
  Pending: 'Not Started',
  Assigned: 'Person Assigned',
  'In Progress': 'Currently Working',
  Resolved: 'Finished',
  Completed: 'Finished',
};

const StatusBadge = ({ status }) => {
  const styles = {
    Resolved: 'bg-[#16A34A] text-white',
    Completed: 'bg-[#16A34A] text-white',
    'In Progress': 'bg-[#CCFBF1] text-[#0F766E]',
    Assigned: 'bg-[#CCFBF1] text-[#0F766E]',
    Pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  };
  return (
    <span
      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
        styles[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {STATUS_LABELS[status] || status || 'Not Started'}
    </span>
  );
};

const UrgencyBadge = ({ level }) => {
  if (level === 'High' || level === 'Critical') {
    return (
      <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold bg-red-50 text-[#DC2626] border border-red-200">
        Urgent
      </span>
    );
  }
  if (level === 'Medium') {
    return (
      <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-[#D97706] border border-amber-200">
        Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#16A34A] border border-emerald-200">
      Low
    </span>
  );
};

const ReportTable = ({ reports = [], onReportClick, onDelete, onUpdateStatus }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedRow, setExpandedRow] = useState(null);
  const itemsPerPage = 8;

  const totalPages = Math.max(1, Math.ceil(reports.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedReports = reports.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  const toggleRow = (id) => setExpandedRow(expandedRow === id ? null : id);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#F7FAF8] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">
                Request #
              </th>
              <th className="px-6 py-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">
                Where &amp; When
              </th>
              <th className="px-6 py-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">
                Help Needed
              </th>
              <th className="px-6 py-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">
                Urgency
              </th>
              <th className="px-6 py-4 text-xs font-bold text-[#64748B] uppercase tracking-wider text-right">
                Progress
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {paginatedReports.map((report) => {
              const isExpanded = expandedRow === report.id;
              return (
                <React.Fragment key={report.id}>
                  <tr
                    onClick={() => {
                      if (onReportClick) onReportClick(report);
                      toggleRow(report.id);
                    }}
                    className={`group cursor-pointer transition-colors ${
                      isExpanded ? 'bg-[#CCFBF1]/30' : 'hover:bg-[#F7FAF8]'
                    }`}
                  >
                    <td className="px-6 py-5">
                      <span className="text-[15px] text-[#0F766E] font-bold group-hover:underline">
                        #{report.id}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[15px] text-[#0F172A] font-semibold">
                          {report.area || report.city || 'Unspecified'}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {report.timestamp || 'Recent'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-[15px] text-[#0F172A] font-medium">
                        {report.issue || report.issue_type || 'General Help'}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <UrgencyBadge level={report.urgency} />
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-3 text-[#64748B]">
                        <StatusBadge status={report.status || 'Pending'} />
                        <ChevronDown
                          size={18}
                          className={`transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-[#0F766E]' : ''
                          }`}
                        />
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[#F7FAF8]">
                      <td colSpan="5" className="px-6 py-6 border-b border-[#E2E8F0]">
                        <div className="flex flex-col lg:flex-row gap-6">
                          <div className="flex-1 space-y-4">
                            <div>
                              <h5 className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-1.5">
                                What Happened
                              </h5>
                              <p className="text-sm text-[#0F172A] bg-white p-4 rounded-xl border border-[#E2E8F0] leading-relaxed">
                                {report.description || 'No additional details provided.'}
                              </p>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                              <div className="bg-white border border-[#E2E8F0] p-3.5 rounded-xl">
                                <h5 className="text-[11px] font-semibold text-[#64748B] uppercase mb-1">
                                  People Affected
                                </h5>
                                <p className="text-sm font-bold text-[#0F172A]">
                                  {report.people || report.people_affected || 0} people
                                </p>
                              </div>
                              <div className="bg-white border border-[#E2E8F0] p-3.5 rounded-xl">
                                <h5 className="text-[11px] font-semibold text-[#64748B] uppercase mb-1">
                                  Vulnerable Group
                                </h5>
                                <p className="text-sm font-bold text-[#0F172A]">
                                  {report.group || report.vulnerable_group || 'Not specified'}
                                </p>
                              </div>
                            </div>

                            {report.explanation && (
                              <div className="bg-[#CCFBF1]/50 border border-[#0F766E]/20 p-4 rounded-xl flex items-start gap-3">
                                <Sparkles size={18} className="text-[#0F766E] mt-0.5 shrink-0" />
                                <div>
                                  <h5 className="text-xs font-bold text-[#073F36] uppercase mb-0.5">
                                    Helpful Note
                                  </h5>
                                  <p className="text-xs text-[#0F766E] leading-relaxed">
                                    {report.explanation}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="lg:w-64 space-y-2.5">
                            <h5 className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-1">
                              Quick Actions
                            </h5>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateStatus(report.id, 'In Progress');
                              }}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#0F766E] text-[#0F172A] text-sm font-semibold transition-colors"
                            >
                              <RefreshCcw size={16} className="text-[#0F766E]" />
                              Start Working
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateStatus(report.id, 'Resolved');
                              }}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#16A34A] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors"
                            >
                              <CheckCircle2 size={16} />
                              Mark as Finished
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(`Remove request #${report.id}? This cannot be undone.`)) {
                                  onDelete(report.id);
                                }
                              }}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 hover:bg-red-600 text-red-600 hover:text-white text-sm font-semibold transition-colors"
                            >
                              <Trash2 size={16} />
                              Remove Request
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 border-t border-[#E2E8F0] flex items-center justify-between bg-[#F7FAF8]">
        <p className="text-xs text-[#64748B]">
          Showing {reports.length === 0 ? 0 : (safePage - 1) * itemsPerPage + 1}–
          {Math.min(reports.length, safePage * itemsPerPage)} of {reports.length} requests
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => setCurrentPage(safePage - 1)}
            className="p-2 text-[#64748B] hover:bg-white rounded-lg disabled:opacity-30 border border-[#E2E8F0]"
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-xs font-semibold text-[#0F172A] px-2">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage(safePage + 1)}
            className="p-2 text-[#64748B] hover:bg-white rounded-lg disabled:opacity-30 border border-[#E2E8F0]"
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportTable;
