import React, { useMemo, useState } from 'react';
import {
  Building2,
  Search,
  MapPin,
  Star,
  Phone,
  Users,
  Target,
  Clock,
  X,
} from 'lucide-react';

const NGOsPage = ({ ngos = [], cityCoordinates = {} }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedSector, setSelectedSector] = useState('All');
  const [selectedNGO, setSelectedNGO] = useState(null);

  const availableCities = useMemo(() => {
    const fromNgos = ngos.map((n) => n.coverage || n.location).filter(Boolean);
    return Array.from(new Set([...fromNgos, ...Object.keys(cityCoordinates)])).sort();
  }, [ngos, cityCoordinates]);

  const availableSectors = useMemo(() => {
    return Array.from(new Set(ngos.map((n) => n.sector).filter(Boolean))).sort();
  }, [ngos]);

  const filteredNGOs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (ngos || []).filter((n) => {
      const name = (n.name || '').toLowerCase();
      const mission = (n.mission || '').toLowerCase();
      const sector = (n.sector || '').toLowerCase();
      const city = n.coverage || n.location || '';
      const matchSearch = !q || name.includes(q) || mission.includes(q) || sector.includes(q) || city.toLowerCase().includes(q);
      const matchCity = selectedCity === 'All' || city === selectedCity;
      const matchSector = selectedSector === 'All' || n.sector === selectedSector;
      return matchSearch && matchCity && matchSector;
    });
  }, [ngos, searchTerm, selectedCity, selectedSector]);

  const stats = useMemo(() => {
    const total = ngos.length;
    const activeMissions = ngos.reduce((sum, n) => sum + (Number(n.activeMissions) || 0), 0);
    const totalMembers = ngos.reduce((sum, n) => sum + (Number(n.members) || 0), 0);
    const coverageCount = new Set(ngos.map((n) => n.coverage || n.location).filter(Boolean)).size;
    return { total, activeMissions, totalMembers, coverageCount };
  }, [ngos]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="max-w-[1600px] mx-auto p-4 sm:p-6 space-y-6">
        {/* Light SaaS Header */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#CCFBF1] text-[#0F766E] text-xs font-semibold">
              Partner Directory
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              Connected NGOs
            </h1>
            <p className="text-sm text-[#64748B]">
              Browse partner organizations, sector specialties, coverage areas, and contact channels.
            </p>
          </div>
          <div className="text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-2.5">
            Showing <span className="font-bold text-[#0F172A]">{filteredNGOs.length}</span> of{' '}
            <span className="font-bold text-[#0F172A]">{stats.total}</span> organizations
          </div>
        </div>

        {/* Real KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Connected NGOs', value: stats.total.toLocaleString(), icon: Building2 },
            { label: 'Active Missions', value: stats.activeMissions.toLocaleString(), icon: Target },
            { label: 'Total Members', value: stats.totalMembers.toLocaleString(), icon: Users },
            { label: 'Coverage Regions', value: stats.coverageCount.toLocaleString(), icon: MapPin },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#64748B]">{item.label}</p>
                <p className="text-2xl font-bold text-[#0F172A] mt-1">{item.value}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center">
                <item.icon size={20} />
              </div>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" size={16} />
            <input
              type="text"
              placeholder="Search NGOs by name, mission, sector, or coverage..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full py-2 pl-9 pr-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] outline-none focus:bg-white focus:border-[#0F766E]"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full py-2 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] outline-none focus:bg-white focus:border-[#0F766E]"
            >
              <option value="All">All Coverage Areas</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="w-full py-2 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm text-[#0F172A] outline-none focus:bg-white focus:border-[#0F766E]"
            >
              <option value="All">All Sectors</option>
              {availableSectors.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* NGO Cards Grid */}
        {filteredNGOs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#E2E8F0] p-12 text-center text-sm text-[#64748B]">
            No NGOs match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredNGOs.map((ngo, idx) => {
              const area = ngo.coverage || ngo.location || 'Unspecified';
              return (
                <div
                  key={ngo.id || ngo.name || idx}
                  onClick={() => setSelectedNGO(ngo)}
                  className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 space-y-4 hover:border-[#0F766E]/50 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0">
                        <Building2 size={20} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#0F172A] leading-snug">{ngo.name}</h3>
                        <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                          <MapPin size={12} /> {area}
                          {ngo.sector && ` · ${ngo.sector}`}
                        </p>
                      </div>
                    </div>
                    {ngo.rating && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-[#D97706] text-xs font-semibold shrink-0">
                        <Star size={12} className="fill-current" /> {ngo.rating}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#64748B] line-clamp-2">
                    {ngo.mission || 'Community relief and emergency response partner.'}
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E2E8F0] text-xs">
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Missions</span>
                      <span className="font-semibold text-[#0F172A]">{ngo.activeMissions ?? 0}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Members</span>
                      <span className="font-semibold text-[#0F172A]">{ngo.members ?? 0}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Response</span>
                      <span className="font-semibold text-[#0F172A]">{ngo.responseTime || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* NGO Detail Modal */}
      {selectedNGO && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#0F766E]">
                  {selectedNGO.sector || 'Partner Organization'}
                </span>
                <h2 className="text-xl font-bold text-[#0F172A]">{selectedNGO.name}</h2>
              </div>
              <button
                onClick={() => setSelectedNGO(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F8FAFC]"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-[#64748B]">
              {selectedNGO.mission || 'No mission statement provided.'}
            </p>

            <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 text-xs">
              <div className="flex items-center gap-2 text-[#0F172A]">
                <MapPin size={14} className="text-[#0F766E]" />
                Coverage: <strong>{selectedNGO.coverage || selectedNGO.location || 'N/A'}</strong>
              </div>
              <div className="flex items-center gap-2 text-[#0F172A]">
                <Clock size={14} className="text-[#0F766E]" />
                Response: <strong>{selectedNGO.responseTime || 'N/A'}</strong>
              </div>
              <div className="flex items-center gap-2 text-[#0F172A]">
                <Users size={14} className="text-[#0F766E]" />
                Members: <strong>{selectedNGO.members ?? 0}</strong>
              </div>
              <div className="flex items-center gap-2 text-[#0F172A]">
                <Phone size={14} className="text-[#0F766E]" />
                Contact: <strong>{selectedNGO.contact || 'N/A'}</strong>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedNGO(null)}
                className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NGOsPage;
