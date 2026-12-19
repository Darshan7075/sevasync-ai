import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Bell, Menu, ShieldCheck } from 'lucide-react';

const ROUTE_TITLES = {
  '/dashboard': 'Home Overview',
  '/analytics': 'Analytics',
  '/reports': 'Help Requests',
  '/tasks': 'Manage Work',
  '/volunteers': 'Manage Volunteers',
  '/resources': 'Distribute Resources',
  '/inventory': 'Resource Inventory',
  '/ngos': 'Partner NGOs',
  '/blood-bank': 'Blood Bank',
  '/ai-insights': 'Smart Helper',
  '/alerts': 'Notifications',
  '/settings': 'Settings',
  '/users': 'Team Accounts',
};

const Navbar = ({ toggleSidebar, notificationsCount = 0 }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const pageTitle = ROUTE_TITLES[location.pathname] || 'SevaSync AI';

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('vol') || q.includes('agent')) {
      navigate('/volunteers');
    } else if (q.includes('res') || q.includes('inv') || q.includes('food') || q.includes('water')) {
      navigate('/resources');
    } else if (q.includes('ai') || q.includes('urg') || q.includes('match')) {
      navigate('/ai-insights');
    } else {
      navigate('/reports');
    }
    setSearchQuery('');
  };

  return (
    <header className="h-16 border-b border-[#E5E9E5] bg-white flex items-center justify-between px-4 md:px-6 sticky top-0 z-[30]">
      {/* Left: Mobile toggle + Breadcrumb + Search */}
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <button
          onClick={toggleSidebar}
          className="lg:hidden p-2 rounded-xl text-[#174D3A] hover:bg-[#E8F0EA]"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div className="hidden sm:flex items-center gap-2 text-sm shrink-0">
          <span className="text-[#64748B] font-medium">SevaSync</span>
          <span className="text-[#E5E9E5]">/</span>
          <span className="font-semibold text-[#1E293B]">{pageTitle}</span>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative max-w-sm w-full hidden md:block ml-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2F7657]" size={15} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search requests, volunteers, supplies..."
            className="w-full py-2 pl-9 pr-4 text-[13px] rounded-xl bg-[#F7F8F6] border border-[#E5E9E5] text-[#1E293B] placeholder:text-[#64748B] outline-none focus:bg-white focus:border-[#174D3A] transition-colors"
          />
        </form>
      </div>

      {/* Right: Notifications & public demo identity */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={() => navigate('/alerts')}
          className="p-2 rounded-xl text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] relative transition-colors"
          aria-label="Notifications"
        >
          <Bell size={19} />
          {notificationsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
              {notificationsCount > 9 ? '9+' : notificationsCount}
            </span>
          )}
        </button>

        <div className="h-6 w-px bg-[#E2E8F0] mx-1" />

        <div className="flex items-center gap-2 rounded-xl bg-[#E8F0EA] px-3 py-2 text-[#174D3A]">
          <ShieldCheck size={17} aria-hidden="true" />
          <span className="text-xs font-semibold">Demo Visitor</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
