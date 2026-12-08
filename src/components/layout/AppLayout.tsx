import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  UserCheck,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppContext';
import { GlobalSearchModal } from '../search/GlobalSearchModal';
import { ToastContainer } from '../ui/ToastContainer';

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    activeWrap: 'bg-[#E9DCFF] text-violet-900 border-[#CFC0FC]',
    activeIcon: 'bg-[#7C3AED] text-white',
    idleIcon: 'bg-[#EFE7FF] text-violet-600',
  },
  {
    to: '/tasks',
    label: 'Tasks',
    icon: CheckSquare,
    end: false,
    activeWrap: 'bg-[#DCEBFF] text-sky-900 border-[#B8D5FE]',
    activeIcon: 'bg-[#0284C7] text-white',
    idleIcon: 'bg-[#E6F1FF] text-sky-600',
  },
  {
    to: '/study',
    label: 'Study Planner',
    icon: BookOpen,
    end: false,
    activeWrap: 'bg-[#D7F7EA] text-teal-900 border-[#A7EBCE]',
    activeIcon: 'bg-[#0D9488] text-white',
    idleIcon: 'bg-[#E3FAF1] text-teal-600',
  },
  {
    to: '/attendance',
    label: 'Attendance',
    icon: UserCheck,
    end: false,
    activeWrap: 'bg-[#FFE0EB] text-rose-900 border-[#FCBBD1]',
    activeIcon: 'bg-[#E11D48] text-white',
    idleIcon: 'bg-[#FFEAF1] text-rose-600',
  },
  {
    to: '/exams',
    label: 'Exams',
    icon: CalendarClock,
    end: false,
    activeWrap: 'bg-[#FFECC7] text-amber-900 border-[#FCD68A]',
    activeIcon: 'bg-[#D97706] text-white',
    idleIcon: 'bg-[#FFF3DA] text-amber-600',
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: Settings,
    end: false,
    activeWrap: 'bg-[#E2E5FF] text-indigo-900 border-[#C3C9FE]',
    activeIcon: 'bg-[#4F46E5] text-white',
    idleIcon: 'bg-[#ECEEFF] text-indigo-600',
  },
] as const;

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data, setIsSearchOpen } = useAppData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const pendingCount = data.tasks.filter((t) => t.status === 'pending').length;

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        return;
      }
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, setIsSearchOpen]);

  const currentNav = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  const renderNavLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `group flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 border ${
                isActive
                  ? `${item.activeWrap} shadow-xs`
                  : 'text-slate-600 hover:bg-[#FAF7FF] hover:text-slate-900 border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                      isActive ? item.activeIcon : item.idleIcon
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.to === '/tasks' && pendingCount > 0 && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : 'bg-[#E6F0FF] text-sky-700'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex text-slate-800">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#FAF8FF]/90 backdrop-blur-md border-r border-[#E4DCF7] z-30">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-[#F0ECF7]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-white flex items-center justify-center shadow-sm shadow-violet-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900 block leading-none">
              ClassPulse
            </span>
            <span className="text-[11px] font-medium text-slate-400">Student Workspace</span>
          </div>
        </div>

        <div className="px-3 pt-4">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-slate-500 bg-white/90 hover:bg-[#EFE7FF]/70 border border-[#E2D8F8] rounded-xl transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <span>Quick search...</span>
            </span>
            <kbd className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md">
              Ctrl K
            </kbd>
          </button>
        </div>

        {renderNavLinks()}

        <div className="p-4 border-t border-[#E8E0F8]">
          <NavLink
            to="/settings"
            className="flex items-center gap-3 p-2.5 rounded-xl bg-gradient-to-r from-[#EFE7FF] to-[#E6F1FF] hover:from-[#E6DAFF] hover:to-[#DAE9FF] border border-[#DDD0FA] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-white text-violet-700 font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
              {data.settings.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {data.settings.displayName}
              </p>
              <p className="text-xs text-slate-400 truncate">Manage profile & data</p>
            </div>
          </NavLink>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] lg:hidden animate-fade-in"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#E8E4EF] flex flex-col transform transition-transform duration-200 ease-out lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile navigation drawer"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#F0ECF7]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-lg text-slate-900">ClassPulse</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {renderNavLinks()}
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-white/95 backdrop-blur border-b border-[#E8E4EF] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-base text-slate-900 truncate">
                {currentNav?.label ?? 'ClassPulse'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Open global search"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-[#FAF8F5] border border-[#E8E4EF] rounded-lg hover:bg-violet-50 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Search</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      <GlobalSearchModal />
      <ToastContainer />
    </div>
  );
}
