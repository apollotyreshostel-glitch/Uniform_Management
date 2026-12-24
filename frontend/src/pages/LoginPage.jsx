import React, { useState } from 'react';
import {
  Shirt,
  Eye,
  EyeOff,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const { state, login, toggleDarkMode } = useApp();
  const { appName, appSubtitle, logoUrl, appIconUrl, darkMode } = state.settings;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const brandMark = logoUrl || appIconUrl;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await login(identifier, password);
      if (!res.ok) {
        setError(res.error || 'Invalid login credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f6fb] dark:bg-[#0e0c18] relative overflow-hidden">
      {/* Subtle violet atmospheric glow */}
      <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-brand-400/20 dark:bg-brand-700/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-brand-300/20 dark:bg-brand-800/20 blur-3xl" />

      {/* Top utility bar */}
      <div className="relative z-10 flex items-center justify-end gap-2 p-4 sm:p-6">
        <button
          type="button"
          onClick={toggleDarkMode}
          title={darkMode ? 'Light Mode' : 'Dark Mode'}
          className="p-2 rounded-xl border border-slate-200/80 dark:border-[#2e2948] bg-white/80 dark:bg-[#1b172e]/80 backdrop-blur text-slate-600 dark:text-slate-300 hover:text-brand-700 transition"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Centered Login Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md surface-card p-7 sm:p-9 shadow-elevated">
          {/* Brand header */}
          <div className="flex flex-col items-center text-center mb-7">
            {brandMark ? (
              <img
                src={brandMark}
                alt={appName}
                className="w-16 h-16 rounded-2xl object-contain border border-slate-200 dark:border-[#322c4a] bg-white p-1.5 shadow-sm mb-4"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white flex items-center justify-center shadow-lg shadow-brand-700/25 mb-4">
                <Shirt className="w-8 h-8" />
              </div>
            )}
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {appName}
            </h1>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
              {appSubtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter username or email"
                  className="input-base pl-10 py-2.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter password"
                  className="input-base pl-10 pr-10 py-2.5"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2 top-1/2 -translate-y-1/2"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5 text-sm font-semibold mt-2"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 mt-6">
            Authorized personnel only • {appName}
          </p>
        </div>
      </div>
    </div>
  );
}
