import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Target,
  FileText,
  Users,
  Package,
  Boxes,
  Sparkles,
  Bell,
  Settings,
  UserCog,
  Shield,
  ChevronRight,
  Droplet,
  Building2,
  BookOpen,
  X,
} from 'lucide-react';

const menuSections = [
  {
    title: 'MAIN',
    items: [
      { icon: LayoutDashboard, label: 'Home', path: '/dashboard' },
      { icon: BarChart3, label: 'Analytics', path: '/analytics' },
      { icon: FileText, label: 'Help Requests', path: '/reports' },
      { icon: Target, label: 'Manage Work', path: '/tasks' },
    ],
  },
  {
    title: 'PEOPLE & SUPPLIES',
    items: [
      { icon: Users, label: 'Manage Volunteers', path: '/volunteers' },
      { icon: Boxes, label: 'Resource Inventory', path: '/inventory' },
      { icon: Package, label: 'Distribute Resources', path: '/resources' },
      { icon: Building2, label: 'Partner NGOs', path: '/ngos' },
      { icon: Droplet, label: 'Blood Bank', path: '/blood-bank' },
    ],
  },
  {
    title: 'SMART TOOLS',
    items: [
      { icon: Sparkles, label: 'Smart Helper', path: '/ai-insights' },
      { icon: Bell, label: 'Notifications', path: '/alerts' },
      { icon: BookOpen, label: 'How SevaSync Works', path: '/how-it-works' },
    ],
  },
  {
    title: 'ACCOUNT',
    items: [
      { icon: Settings, label: 'Settings', path: '/settings' },
      { icon: UserCog, label: 'Team Accounts', path: '/users' },
    ],
  },
];

const Sidebar = ({ isOpen, toggleSidebar }) => {
  return (
    <>
      <aside
        className={`
          fixed inset-y-0 left-0 z-[40] w-[256px] bg-[#174D3A] text-white border-r border-[#2F7657]/40 transition-transform duration-300
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:static'}
          flex flex-col h-full
        `}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2F7657] flex items-center justify-center text-white shadow-sm">
              <Shield size={20} />
            </div>
            <div>
              <h1 className="text-[17px] font-bold tracking-tight leading-none text-white">
                SevaSync AI
              </h1>
              <p className="text-[10px] text-[#E8F0EA]/80 font-semibold tracking-wider uppercase mt-1">
                Community Help
              </p>
            </div>
          </div>
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-1.5 rounded-lg text-[#D1FAE5] hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          {menuSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <h3 className="px-3 text-[11px] font-bold text-[#D1FAE5]/60 tracking-[0.08em] mb-2">
                {section.title}
              </h3>
              {section.items.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.path}
                  onClick={() => {
                    if (isOpen) toggleSidebar();
                  }}
                  className={({ isActive }) => `
                    flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-150
                    ${
                      isActive
                        ? 'bg-[#E8F0EA] text-[#174D3A] font-semibold shadow-sm'
                        : 'text-[#E8F0EA]/85 hover:bg-[#2F7657]/50 hover:text-white'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <item.icon size={18} />
                    <span className="text-[14px]">{item.label}</span>
                  </div>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* User Profile */}
        <div className="p-4 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-[#2F7657]/40 border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E8F0EA] text-[#174D3A] flex items-center justify-center font-bold uppercase text-sm">
              D
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-white truncate">
                Demo Visitor
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                <span className="text-[11px] text-[#E8F0EA]/80 capitalize truncate">
                  Public demo · sample data
                </span>
              </div>
            </div>
            <ChevronRight size={14} className="text-[#E8F0EA]/70 shrink-0" />
          </div>
        </div>
      </aside>

      {isOpen && (
        <div
          onClick={toggleSidebar}
          className="lg:hidden fixed inset-0 z-[35] bg-slate-900/40 backdrop-blur-[1px]"
        />
      )}
    </>
  );
};

export default Sidebar;
