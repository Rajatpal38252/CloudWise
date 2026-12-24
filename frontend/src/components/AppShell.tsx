import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitCompare,
  History,
  Info,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { CloudWiseLogo } from './CloudWiseLogo';
import { CommandPalette } from './CommandPalette';
import { SmartAdvisorPanel } from './SmartAdvisorPanel';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { cn } from '../lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, authRequired: true },
  { to: '/recommend', label: 'Cloud DNA Profiler', icon: Compass, authRequired: false },
  { to: '/calculator', label: 'Cost Simulator', icon: Calculator, authRequired: false },
  { to: '/compare', label: 'Model Comparison', icon: GitCompare, authRequired: false },
  { to: '/history', label: 'History & Reports', icon: History, authRequired: true },
  { to: '/about', label: 'About CloudWise', icon: Info, authRequired: false },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Real live API health status probe (never faked)
  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) setApiStatus(res.status === 'ok' ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#f4f7fb] dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B1120]/95 backdrop-blur-md transition-all duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[74px]' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800/70">
          <Link to="/" className="overflow-hidden">
            <CloudWiseLogo size="sm" showText={!collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-cyan-500/12 dark:bg-[#00D9FF]/12 text-cyan-700 dark:text-[#00D9FF] border border-cyan-500/30'
                      : 'text-slate-600 dark:text-slate-400 border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100',
                    collapsed && 'justify-center px-2'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800/70 p-3 space-y-2">
          <button
            type="button"
            onClick={() => setAdvisorOpen(true)}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500/15 to-violet-500/15 border border-cyan-500/25 px-3 py-2 text-xs font-semibold text-cyan-700 dark:text-[#00D9FF] hover:opacity-90 transition-opacity',
              collapsed && 'justify-center px-2'
            )}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Smart Advisor</span>}
          </button>

          <div
            className={cn(
              'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium',
              collapsed && 'justify-center px-0'
            )}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full shrink-0',
                apiStatus === 'online'
                  ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                  : apiStatus === 'checking'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-400'
              )}
            />
            {!collapsed && (
              <span className="text-slate-500 dark:text-slate-400 truncate">
                API: {apiStatus === 'online' ? 'Online (/health)' : apiStatus === 'checking' ? 'Checking…' : 'Offline'}
              </span>
            )}
          </div>

          {isAuthenticated && user ? (
            <div className={cn('flex items-center gap-2 pt-1', collapsed && 'flex-col')}>
              {!collapsed && (
                <div className="min-w-0 flex-1 px-1">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {user.full_name}
                  </p>
                  <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                    {user.role === 'evaluator' ? 'Evaluator Account' : user.email}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className={cn(
                'flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity',
                collapsed && 'justify-center px-2'
              )}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign In</span>}
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="h-full w-72 bg-white dark:bg-[#0B1120] border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <CloudWiseLogo size="sm" />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                        isActive
                          ? 'bg-cyan-500/15 text-cyan-700 dark:text-[#00D9FF]'
                          : 'text-slate-600 dark:text-slate-300'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAdvisorOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-700 dark:text-[#00D9FF]"
              >
                <Sparkles className="h-4 w-4" /> Open Smart Advisor
              </button>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-500"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-3 py-2 text-xs font-semibold text-white dark:text-[#070B14]"
                >
                  <LogIn className="h-4 w-4" /> Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/70 bg-white/80 dark:bg-[#070B14]/80 px-4 md:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101827] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:border-cyan-500/40 transition-colors w-48 sm:w-64"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 text-left truncate">Search features…</span>
              <kbd className="hidden sm:inline rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[10px]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Open Smart Advisor"
              onClick={() => setAdvisorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-[#00D9FF] hover:bg-cyan-500/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Advisor</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101827] p-2 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-violet-500" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} onOpenAdvisor={() => setAdvisorOpen(true)} />
      <SmartAdvisorPanel open={advisorOpen} onClose={() => setAdvisorOpen(false)} />
    </div>
  );
}
