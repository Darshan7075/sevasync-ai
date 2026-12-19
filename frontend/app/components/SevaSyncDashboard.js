'use client';
import React, { useState, useEffect } from 'react';
import { AlertCircle, Users, Package, MapPin, CheckCircle } from 'lucide-react';
import { api } from '../lib/api';

const SevaSyncDashboard = () => {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({ total: 0, urgent: 0, pending: 0, volunteers: 0 });

  const fetchStats = async () => {
    try {
      // Fetch Dashboard Stats
      const statsData = await api.getStats();
      
      // Fetch Priority Reports
      const reportsData = await api.getPriorityReports(10);

      // Transform backend reports to match the component's expected format
      const formattedReports = reportsData.map(report => ({
        id: report.case_id || report.id,
        ngo_name: report.ngo_name || 'Global Welfare',
        description: report.description,
        category: report.issue_type,
        people_affected: report.people_affected,
        urgency: report.urgency || report.urgency_level || 'Medium',
        status: report.status,
        location: report.area || report.city
      }));

      setReports(formattedReports);
      setStats({
        total: statsData.total_reports || 0,
        urgent: statsData.high_urgency || 0,
        pending: statsData.open_cases || 0,
        volunteers: statsData.available_volunteers || 0
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const getUrgencyColor = (urgency) => {
    if (urgency === 'High') return 'bg-red-100 text-red-700 border-red-200';
    if (urgency === 'Medium') return 'bg-orange-100 text-orange-700 border-orange-200';
    return 'bg-blue-100 text-blue-700 border-blue-200';
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] p-8 font-sans text-gray-900">
      {/* Header */}
      <header className="mb-10 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">SevaSync AI</h1>
          <p className="text-gray-500 font-medium">NGO Command Center • Real-time Intelligence</p>
        </div>
        <button className="bg-[#1a73e8] hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-semibold transition-all shadow-md">
          + New Report
        </button>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {[
          { label: 'Total Requests', value: stats.total, icon: Package, color: 'text-blue-600' },
          { label: 'Critical Cases', value: stats.urgent, icon: AlertCircle, color: 'text-red-600' },
          { label: 'Active Volunteers', value: stats.volunteers, icon: Users, color: 'text-green-600' },
        ].map((item, idx) => (
          <div key={idx} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center space-x-4">
            <div className={`p-3 rounded-2xl bg-gray-50 ${item.color}`}><item.icon size={28} /></div>
            <div>
              <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">{item.label}</p>
              <p className="text-3xl font-black">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex justify-between items-center">
          <h2 className="text-xl font-bold">Priority Assistance Queue</h2>
          <span className="text-sm bg-gray-100 px-3 py-1 rounded-full text-gray-600 font-medium">Live Feed</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 text-gray-500 text-sm uppercase">
              <tr>
                <th className="p-4 pl-8">Issue & Location</th>
                <th className="p-4">Category</th>
                <th className="p-4 text-center">Urgency</th>
                <th className="p-4">Status</th>
                <th className="p-4 pr-8 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 pl-8">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-md">{report.ngo_name}</span>
                      <span className="text-xs font-semibold text-gray-400">{report.id}</span>
                    </div>
                    <p className="font-bold text-gray-800 line-clamp-2">{report.description}</p>
                    <div className="flex items-center text-gray-400 text-sm mt-1">
                      <MapPin size={14} className="mr-1" /> {report.location}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-bold uppercase">
                      {report.category}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-4 py-1.5 rounded-full text-sm font-black border uppercase tracking-widest ${getUrgencyColor(report.urgency)}`}>
                      {report.urgency}
                    </span>
                  </td>
                  <td className="p-4 text-sm font-semibold italic text-gray-500">
                    {report.status}
                  </td>
                  <td className="p-4 pr-8 text-right">
                    <button className="bg-white border-2 border-gray-900 hover:bg-gray-900 hover:text-white text-gray-900 px-4 py-1.5 rounded-xl font-bold text-sm transition-all">
                      Match Volunteer
                    </button>
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-gray-500">
                    No active reports to display.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SevaSyncDashboard;
