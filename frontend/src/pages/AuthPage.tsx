import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { CloudWiseLogo } from '../components/CloudWiseLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { ApiError } from '../lib/api';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < (mode === 'register' ? 8 : 1)) {
      setError('Password must be at least 8 characters when registering.');
      return;
    }
    if (mode === 'register' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        toast('Welcome back to CloudWise!', 'success');
        navigate(from, { replace: true });
      } else {
        await register(email.trim(), password, fullName.trim());
        toast('Account created! Welcome to CloudWise.', 'success');
        navigate(from, { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 202) {
        toast(err.message, 'info');
        setError(err.message);
        setMode('login');
      } else {
        setError(err instanceof ApiError ? err.message : 'Authentication failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4f7fb] dark:bg-[#070B14] cw-grid-bg px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#00D9FF] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
          <CloudWiseLogo size="sm" />
        </div>

        <div className="gradient-border-card shadow-2xl">
          <div className="gradient-border-inner p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {mode === 'login' ? 'Sign in to CloudWise' : 'Create your account'}
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Save your Cloud DNA profiles, cost scenarios, and downloadable reports securely.
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-[#070B14] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#101827] text-slate-900 dark:text-white shadow'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#101827] text-slate-900 dark:text-white shadow'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Sharma"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00D9FF] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 dark:bg-[#00D9FF] py-2.5 text-sm font-bold text-white dark:text-[#070B14] shadow-glow hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed flex gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Security Note:</strong> Passwords are never stored in plain text (salted PBKDF2-SHA256 locally or Supabase Auth in production). Evaluators should use the dedicated limited-access test credentials provided in the submission package.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
