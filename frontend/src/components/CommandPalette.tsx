import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calculator,
  Compass,
  GitCompare,
  History,
  Info,
  LayoutDashboard,
  LogIn,
  Moon,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenAdvisor: () => void;
}

export function CommandPalette({ open, onClose, onOpenAdvisor }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const actions = useMemo(
    () => [
      { id: 'dash', label: 'Dashboard Overview', group: 'Navigate', icon: LayoutDashboard, run: () => navigate('/dashboard') },
      { id: 'rec', label: 'Cloud DNA Profiler & Recommendation', group: 'Navigate', icon: Compass, run: () => navigate('/recommend') },
      { id: 'cost', label: 'What-If Cost Simulator & Budget Radar', group: 'Navigate', icon: Calculator, run: () => navigate('/calculator') },
      { id: 'cmp', label: 'IaaS vs PaaS vs SaaS Comparison', group: 'Navigate', icon: GitCompare, run: () => navigate('/compare') },
      { id: 'hist', label: 'Recommendation History & Reports', group: 'Navigate', icon: History, run: () => navigate('/history') },
      { id: 'about', label: 'About CloudWise & Architecture', group: 'Navigate', icon: Info, run: () => navigate('/about') },
      { id: 'adv', label: 'Open CloudWise Smart Advisor', group: 'Tools', icon: Sparkles, run: onOpenAdvisor },
      {
        id: 'theme',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        group: 'Preferences',
        icon: theme === 'dark' ? Sun : Moon,
        run: toggleTheme,
      },
      ...(!isAuthenticated
        ? [{ id: 'auth', label: 'Sign In / Create Account', group: 'Account', icon: LogIn, run: () => navigate('/auth') }]
        : []),
    ],
    [navigate, onOpenAdvisor, theme, toggleTheme, isAuthenticated]
  );

  const filtered = actions.filter(
    (a) =>
      a.label.toLowerCase().includes(query.toLowerCase()) ||
      a.group.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/60 backdrop-blur-sm px-4 pt-[12vh]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-300/80 dark:border-slate-700/80 bg-white dark:bg-[#101827] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a feature, simulator, or setting…"
                className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-400">
                ESC
              </kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">No matching commands found.</div>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.run();
                        onClose();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-700 dark:hover:text-[#00D9FF] transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="flex-1 font-medium">{item.label}</span>
                      <span className="text-[11px] text-slate-400">{item.group}</span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
