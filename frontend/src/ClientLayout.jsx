'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from './lib/api';
import { LanguageContext, SUPPORTED_LANGS, t } from './lib/i18n';
import FAB from './components/ui/FAB';
import DemoController from './components/ui/DemoController';
import { Toaster } from 'react-hot-toast';

/* ── Theme & Crisis Context ── */
export const ThemeContext = createContext({ dark: false, toggle: () => {} });
export const CrisisContext = createContext({ crisis: null, activate: () => {}, deactivate: () => {} });

export function useTheme() { return useContext(ThemeContext); }
export function useCrisis() { return useContext(CrisisContext); }

/* ── Material Symbol helper ── */
function M({ icon, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} style={{ fontSize: 'inherit' }}>{icon}</span>;
}

const NAV_GROUPS = [
  {
    title: 'OPERATIONS',
    items: [
      { href: '/dashboard',     icon: 'dashboard',     label: 'Command Center' },
      { href: '/map',           icon: 'explore',       label: 'Tactical Map' },
      { href: '/reports',       icon: 'assignment',    label: 'Incident Reports' },
      { href: '/assignments',   icon: 'task_alt',      label: 'Mission Tasks' },
    ]
  },
  {
    title: 'RESOURCES',
    items: [
      { href: '/volunteers',    icon: 'group',         label: 'Responders' },
      { href: '/blood-bank',    icon: 'bloodtype',     label: 'Blood Inventory' },
      { href: '/resources',     icon: 'inventory_2',   label: 'Supply Chain' },
    ]
  },
  {
    title: 'INTELLIGENCE',
    items: [
      { href: '/alerts',        icon: 'warning',       label: 'Smart Alerts' },
      { href: '/chat',          icon: 'smart_toy',     label: 'AI Assistant' },
    ]
  },
  {
    title: 'USER',
    items: [
      { href: '/profile',       icon: 'account_circle',label: 'My Profile' },
      { href: '/settings',      icon: 'settings',      label: 'Configuration' },
    ]
  }
];

export default function ClientLayout({ children }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifList, setNotifList] = useState([]);
  const [lang, setLang] = useState('en');
  const [dark, setDark] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [crisis, setCrisis] = useState(null);

  const toggleDark = () => setDark(d => !d);
  const activateCrisis = (type, area) => setCrisis({ type, area, startTime: new Date().toISOString() });
  const deactivateCrisis = async () => {
    if (crisis?.id) {
      try { await api.resolveCrisis(crisis.id); } catch(e) {}
    }
    setCrisis(null);
  };

  const fetchGlobals = async () => {
    try {
      const notifs = await api.getNotifications('admin', 10);
      setNotifList(notifs);
      setUnreadCount(notifs.filter(n => !n.is_read).length);

      const crises = await api.getCrises(true);
      if (crises && crises.length > 0) {
        const top = crises[0];
        setCrisis({ type: top.type, area: top.area, startTime: top.started_at, id: top.id });
      } else {
        setCrisis(null);
      }
    } catch (err) {
      console.error("Global sync failed:", err);
    }
  };

  useEffect(() => {
    fetchGlobals();
    const interval = setInterval(fetchGlobals, 15000);
    return () => clearInterval(interval);
  }, [pathname]);

  useEffect(() => {
    try { const s = localStorage.getItem('sevasync.lang'); if (s) setLang(s); } catch {}
    try { const d = localStorage.getItem('sevasync.dark'); if (d === 'true') setDark(true); } catch {}
  }, []);

  useEffect(() => { try { localStorage.setItem('sevasync.lang', lang); } catch {} }, [lang]);
  useEffect(() => {
    try { localStorage.setItem('sevasync.dark', dark.toString()); } catch {}
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [dark]);

  useEffect(() => { setDrawerOpen(false); }, [pathname]);

  const isLanding = pathname === '/';

  return (
    <ThemeContext.Provider value={{ dark, toggle: toggleDark }}>
    <CrisisContext.Provider value={{ crisis, activate: activateCrisis, deactivate: deactivateCrisis }}>
    <LanguageContext.Provider value={{ lang, setLang }}>
    <div className={`flex h-screen overflow-hidden ${dark ? 'dark bg-slate-900 text-slate-100' : 'bg-[#F9FAFB] text-slate-900'} ${crisis ? 'crisis-mode' : ''}`}>
      
      {/* ─── Sidebar ─── */}
      {!isLanding && (
        <aside className={`fixed inset-y-0 left-0 z-40 w-[260px] transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:flex lg:flex-col
          ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}
          ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border-r shadow-sm
        `}>
          <div className="flex items-center justify-between h-16 px-6 border-b border-inherit">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-blue-500/20">
                S
              </div>
              <div>
                <span className={`text-lg font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-800'}`}>SevaSync</span>
                <span className="text-lg font-bold text-blue-500 tracking-tight ml-0.5">AI</span>
              </div>
            </Link>
            <button onClick={() => setDrawerOpen(false)} className="lg:hidden p-1 text-slate-400 hover:text-slate-600">
              <M icon="close" className="text-xl" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto py-6 px-4 space-y-8">
            {NAV_GROUPS.map((group, idx) => (
              <div key={idx}>
                <div className="px-3 mb-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {group.title}
                </div>
                <nav className="space-y-1">
                  {group.items.map(item => {
                    const active = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group
                          ${active
                            ? `bg-blue-50 text-blue-700 ${dark ? 'bg-blue-500/15 text-blue-400' : ''}`
                            : `text-slate-600 hover:bg-slate-50 ${dark ? 'text-slate-400 hover:bg-slate-800' : ''}`
                          }`}
                      >
                        <M icon={item.icon} className={`text-xl ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 group-hover:text-slate-500'}`} />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Mobile Drawer Overlay */}
      {drawerOpen && !isLanding && (
        <div className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden" onClick={() => setDrawerOpen(false)} />
      )}

      {/* ─── Main Content Wrapper ─── */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
        
        {/* Top Bar */}
        {!isLanding && (
          <header className={`h-16 flex items-center justify-between px-4 lg:px-8 border-b transition-colors z-20
            ${crisis ? 'bg-red-50/90 border-red-200 dark:bg-red-950/80 dark:border-red-900/50' : dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}
          `}>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDrawerOpen(true)}
                className={`p-2 rounded-lg transition-colors lg:hidden ${dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
              >
                <M icon="menu" className="text-2xl" />
              </button>
              
              {/* Search Bar */}
              <div className="hidden sm:flex items-center relative text-slate-400 focus-within:text-blue-500 transition-colors">
                <M icon="search" className="absolute left-3 text-lg" />
                <input 
                  type="text" 
                  placeholder="Search resources, reports..." 
                  className={`pl-10 pr-4 py-2 text-sm rounded-full w-64 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all
                    ${dark ? 'bg-slate-800 text-white placeholder-slate-500' : 'bg-slate-100 text-slate-900 placeholder-slate-500'}
                  `}
                />
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2 lg:gap-4">
              
              {/* Crisis Indicator in Top Bar */}
              {crisis && (
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800 animate-pulse">
                  <M icon="emergency" className="text-lg" />
                  <span className="text-xs font-bold uppercase tracking-wider">Crisis Mode</span>
                </div>
              )}

              {/* Theme Toggle */}
              <button
                onClick={toggleDark}
                className={`p-2 rounded-full transition-colors ${dark ? 'hover:bg-slate-800 text-yellow-400' : 'hover:bg-slate-100 text-slate-500'}`}
              >
                <M icon={dark ? 'light_mode' : 'dark_mode'} className="text-xl" />
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className={`relative p-2 rounded-full transition-colors ${dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
                >
                  <M icon={unreadCount > 0 ? 'notifications_active' : 'notifications'} className="text-xl" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-md animate-bounceIn">
                      {unreadCount}
                    </span>
                  )}
                </button>
                
                {/* Notification Dropdown */}
                {notifOpen && (
                  <div className={`absolute right-0 mt-2 w-80 rounded-2xl shadow-xl border z-50 overflow-hidden origin-top-right animate-scaleIn
                    ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}
                  `}>
                     <div className={`px-4 py-3 border-b flex justify-between items-center ${dark ? 'bg-slate-800/50 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                       <span className="font-bold text-xs uppercase text-slate-500">System Alerts</span>
                       <Link href="/notifications" onClick={() => setNotifOpen(false)} className="text-[10px] text-blue-500 font-bold uppercase hover:underline">View All</Link>
                     </div>
                     <div className="max-h-[300px] overflow-y-auto">
                     {notifList.length === 0 ? (
                       <div className="px-4 py-8 text-center text-slate-400">
                          <M icon="notifications_none" className="text-3xl mb-2 opacity-50" />
                          <p className="text-xs font-medium">No pending alerts</p>
                       </div>
                     ) : (
                       notifList.map(n => {
                         const style = n.type === 'critical' ? { icon: 'error', bg: 'text-red-500' } :
                                       n.type === 'warning' ? { icon: 'warning', bg: 'text-amber-500' } :
                                       { icon: 'info', bg: 'text-blue-500' };
                         return (
                           <div key={n.id} onClick={() => setNotifOpen(false)} className={`px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer border-b last:border-0 border-slate-50 dark:border-slate-800/50 flex gap-3 transition-colors ${n.is_read ? 'opacity-60' : ''}`}>
                             <M icon={style.icon} className={`text-xl mt-0.5 ${style.bg}`} />
                             <div>
                               <div className="text-sm font-bold line-clamp-1">{n.title}</div>
                               <div className="text-xs text-slate-500 mt-1 line-clamp-2">{n.message}</div>
                             </div>
                           </div>
                         );
                       })
                     )}
                     </div>
                  </div>
                )}
              </div>

              {/* Avatar */}
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold shadow-sm ml-2 cursor-pointer hover:bg-blue-600 transition-colors">
                A
              </div>
            </div>
          </header>
        )}

        {/* Global Crisis Alert Strip */}
        {crisis && !isLanding && (
          <div className="bg-red-600 text-white px-4 py-2.5 flex items-center justify-center gap-3 shadow-md z-10 animate-pulseNotice">
            <M icon="campaign" className="text-xl animate-bounce" />
            <span className="text-sm font-bold tracking-wide uppercase">CRITICAL ALERT: {crisis.type} emergency detected in {crisis.area}</span>
            <button onClick={deactivateCrisis} className="ml-4 bg-white/20 hover:bg-white/30 px-3 py-1 rounded text-xs font-bold transition-colors">
              Acknowledge
            </button>
          </div>
        )}

        {/* Scrollable Main Content */}
        <main className={`flex-1 overflow-y-auto ${isLanding ? '' : 'p-6 md:p-8'}`}>
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>

        {!isLanding && pathname !== '/data-input' && <FAB href="/data-input" />}
      </div>

      <Toaster position="bottom-left" reverseOrder={false} />
      {!isLanding && <DemoController />}
    </div>
    </LanguageContext.Provider>
    </CrisisContext.Provider>
    </ThemeContext.Provider>
  );
}
