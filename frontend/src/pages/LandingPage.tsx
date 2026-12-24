import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cloud,
  Cpu,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { CloudWiseLogo } from '../components/CloudWiseLogo';
import { useTheme } from '../context/ThemeContext';

const PREVIEW_TABS = [
  {
    id: 'dna',
    label: 'Cloud DNA Match',
    badge: 'Rule-based Scoring',
    title: 'Transparent IaaS, PaaS & SaaS Evaluation',
    desc: 'Every recommendation breaks down exact points across 9 workload parameters — zero black-box AI or random values.',
    metrics: [
      { k: 'PaaS Match', v: '89.4%', c: '#00D9FF' },
      { k: 'IaaS Match', v: '62.9%', c: '#8B5CF6' },
      { k: 'SaaS Match', v: '57.1%', c: '#10B981' },
    ],
  },
  {
    id: 'cost',
    label: 'What-If Simulator',
    badge: 'Illustrative Rates',
    title: 'Live Multi-Cloud Budget Radar',
    desc: 'Slide vCPU, RAM, storage, bandwidth, and user growth to instantly project monthly/annual costs across AWS, Azure, and GCP.',
    metrics: [
      { k: 'AWS Sample', v: '$164/mo', c: '#00D9FF' },
      { k: 'Azure Sample', v: '$171/mo', c: '#8B5CF6' },
      { k: 'GCP Sample', v: '$157/mo', c: '#10B981' },
    ],
  },
  {
    id: 'arch',
    label: 'Architecture Builder',
    badge: 'React Flow + PNG',
    title: 'Interactive Cloud Topology Blueprints',
    desc: 'Drag, inspect, zoom, and export proposed user architectures as crisp PNGs — distinct from CloudWise’s own deployed stack.',
    metrics: [
      { k: 'Client → CDN', v: 'TLS 1.3', c: '#00D9FF' },
      { k: 'API Tier', v: 'FastAPI', c: '#8B5CF6' },
      { k: 'Data Layer', v: 'RLS Enabled', c: '#10B981' },
    ],
  },
];

const MODEL_CARDS = [
  {
    name: 'IaaS',
    full: 'Infrastructure as a Service',
    color: '#8B5CF6',
    icon: Cpu,
    desc: 'Virtual machines, storage, and networking with full OS control for custom stacks, ML, and enterprise workloads.',
    examples: 'AWS EC2 · Azure VMs · Compute Engine',
  },
  {
    name: 'PaaS',
    full: 'Platform as a Service',
    color: '#00D9FF',
    icon: Layers,
    desc: 'Managed runtime and scaling so teams deploy code faster without patching servers or configuring load balancers.',
    examples: 'Render · Vercel · Cloud Run · App Service',
  },
  {
    name: 'SaaS',
    full: 'Software as a Service',
    color: '#10B981',
    icon: Cloud,
    desc: 'Turnkey browser-ready software ideal for productivity, CRM, and standardized workflows with minimal IT burden.',
    examples: 'Google Workspace · Microsoft 365 · Salesforce',
  },
];

export function LandingPage() {
  const [mouse, setMouse] = useState({ x: 50, y: 30 });
  const [activePreview, setActivePreview] = useState('dna');
  const { theme, toggleTheme } = useTheme();
  const currentTab = PREVIEW_TABS.find((t) => t.id === activePreview) || PREVIEW_TABS[0];

  return (
    <div
      className="min-h-screen bg-[#f4f7fb] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 overflow-x-hidden"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMouse({
          x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
          y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
        });
      }}
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/70 bg-white/80 dark:bg-[#070B14]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <CloudWiseLogo size="md" />
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link to="/recommend" className="hover:text-cyan-600 dark:hover:text-[#00D9FF] transition-colors">
              Cloud DNA
            </Link>
            <Link to="/calculator" className="hover:text-cyan-600 dark:hover:text-[#00D9FF] transition-colors">
              Cost Simulator
            </Link>
            <Link to="/compare" className="hover:text-cyan-600 dark:hover:text-[#00D9FF] transition-colors">
              Compare Models
            </Link>
            <Link to="/about" className="hover:text-cyan-600 dark:hover:text-[#00D9FF] transition-colors">
              Architecture
            </Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-violet-500" />}
            </button>
            <Link
              to="/auth"
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:border-cyan-500/50 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/recommend"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-white dark:text-[#070B14] shadow-glow hover:opacity-90 transition-opacity"
            >
              Get Started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative cw-grid-bg py-20 sm:py-28 px-4 sm:px-6 overflow-hidden">
        {/* Mouse-responsive ambient glow (desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 opacity-45 transition-opacity duration-300"
          style={{
            background: `radial-gradient(640px circle at ${mouse.x}% ${mouse.y}%, rgba(0,217,255,0.16), transparent 55%)`,
          }}
        />
        {/* Lightweight animated SVG cloud network */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 500"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25 dark:opacity-35"
          preserveAspectRatio="xMidYMid slice"
        >
          <g stroke="#00D9FF" strokeWidth="1" strokeOpacity="0.35">
            <line x1="120" y1="110" x2="360" y2="190" />
            <line x1="360" y1="190" x2="620" y2="95" />
            <line x1="620" y1="95" x2="880" y2="180" />
            <line x1="880" y1="180" x2="1080" y2="105" />
            <line x1="210" y1="360" x2="460" y2="300" />
            <line x1="460" y1="300" x2="770" y2="380" />
            <line x1="770" y1="380" x2="1020" y2="310" />
            <line x1="360" y1="190" x2="460" y2="300" stroke="#8B5CF6" />
            <line x1="880" y1="180" x2="770" y2="380" stroke="#8B5CF6" />
          </g>
          {[
            [120, 110, '#00D9FF'],
            [360, 190, '#8B5CF6'],
            [620, 95, '#00D9FF'],
            [880, 180, '#10B981'],
            [1080, 105, '#00D9FF'],
            [210, 360, '#8B5CF6'],
            [460, 300, '#00D9FF'],
            [770, 380, '#F59E0B'],
            [1020, 310, '#8B5CF6'],
          ].map(([cx, cy, fill], i) => (
            <motion.circle
              key={i}
              cx={cx as number}
              cy={cy as number}
              r={5}
              fill={fill as string}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
              animate={{ opacity: [0.45, 1, 0.45], scale: [0.9, 1.35, 0.9] }}
              transition={{ duration: 3 + (i % 3), repeat: Infinity, delay: i * 0.25 }}
            />
          ))}
        </svg>

        <div className="relative mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold text-cyan-700 dark:text-[#00D9FF] mb-6"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Cloud Hackathon 2026 · Fundamental Cloud Computing (25VA302)
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
          >
            Architect Smarter.{' '}
            <span className="bg-gradient-to-r from-[#00D9FF] via-cyan-400 to-[#8B5CF6] bg-clip-text text-transparent">
              Scale Better.
            </span>
            <br />
            Spend Wisely.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed"
          >
            CloudWise helps students, startups, and engineers pick the right cloud service model
            (<strong>IaaS</strong>, <strong>PaaS</strong>, or <strong>SaaS</strong>), estimate
            illustrative multi-cloud costs, and visualize interactive architecture blueprints — powered
            exclusively by transparent logic and free-tier cloud infrastructure.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.24 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link
              to="/recommend"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] px-6 py-3 text-sm font-bold text-white dark:text-[#070B14] shadow-glow hover:opacity-90 transition-opacity"
            >
              Get Started — Cloud DNA <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/calculator"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-[#101827]/90 px-6 py-3 text-sm font-semibold text-slate-800 dark:text-white hover:border-cyan-500/50 transition-colors"
            >
              Explore Demo Simulator
            </Link>
          </motion.div>

          {/* Interactive Product Preview */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.34 }}
            className="mt-14 gradient-border-card text-left shadow-2xl"
          >
            <div className="gradient-border-inner p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex flex-wrap gap-2">
                  {PREVIEW_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActivePreview(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        activePreview === t.id
                          ? 'bg-cyan-600 dark:bg-[#00D9FF] text-white dark:text-[#070B14]'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-[#00D9FF]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                  {currentTab.badge}
                </span>
              </div>

              <div className="mt-5 grid gap-6 md:grid-cols-5 items-center">
                <div className="md:col-span-3 space-y-2">
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {currentTab.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {currentTab.desc}
                  </p>
                  <p className="text-[11px] text-slate-400 pt-1">
                    Preview snapshot shown for illustration — launch the tool above to compute your real workload.
                  </p>
                </div>
                <div className="md:col-span-2 grid grid-cols-1 gap-2.5">
                  {currentTab.metrics.map((m) => (
                    <div
                      key={m.k}
                      className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B14]/70 px-4 py-2.5"
                    >
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.k}</span>
                      <span className="font-display text-sm font-bold" style={{ color: m.c }}>
                        {m.v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Cloud Service Models Overview */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Three Core Cloud Service Models
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Understand the trade-offs between control, scalability, maintenance burden, and cost before you deploy.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {MODEL_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.name} className="glass-panel-hover p-6 flex flex-col">
                <div
                  className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${card.color}20`, color: card.color }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex items-baseline gap-2">
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {card.name}
                  </h3>
                  <span className="text-[11px] font-medium text-slate-400">{card.full}</span>
                </div>
                <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
                  {card.desc}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  {card.examples}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why CloudWise */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
        <div className="glass-panel p-6 sm:p-8 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Zap,
              title: '100% Free-Tier Cloud Stack',
              desc: 'Hosted on Vercel, Render, and Supabase free plans with zero credit card requirements and zero paid AI APIs.',
            },
            {
              icon: BarChart3,
              title: 'Honest, Transparent Math',
              desc: 'Every recommendation score and illustrative AWS/Azure/GCP rate formula is documented and open to inspection.',
            },
            {
              icon: ShieldCheck,
              title: 'Security & Isolation Built In',
              desc: 'JWT authentication, PBKDF2/Supabase Auth password safety, and strict per-user Row Level Security (RLS) policies.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="space-y-2">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800/80 pt-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>CloudWise · Cloud Hackathon 2026 · Problem 2 (Course 25VA302)</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/compare" className="hover:text-[#00D9FF]">Comparison</Link>
            <Link to="/about" className="hover:text-[#00D9FF]">About & Health</Link>
            <Link to="/auth" className="hover:text-[#00D9FF]">Sign In</Link>
          </div>
        </footer>
      </section>
    </div>
  );
}
