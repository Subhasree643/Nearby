import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { Mail, ArrowRight, ArrowLeft, Sun, Moon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export const ForgotPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const { showToast } = useApp();
  const { isDark, toggleTheme } = useTheme();
  const role = searchParams.get('role') || 'customer';

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.forgotPassword(cleanEmail);
      setLoading(false);

      if (res && res.success === false) {
        setError(res.message || 'Unable to process reset request. Please check your email.');
        return;
      }

      setSubmitted(true);
      showToast('success', `Password reset instructions sent to ${cleanEmail}`, 'Email Dispatched');
    } catch (err) {
      setLoading(false);
      setError(err?.message || 'Server error. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
      {/* Top back button & Theme Toggle */}
      <div className="max-w-md w-full mx-auto mb-6 flex items-center justify-between">
        <Link
          to={`/auth/login?role=${role}`}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>

        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1F222B] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-400 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-cyan-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>

      <div className="max-w-md w-full mx-auto bg-white dark:bg-[#1F222B] rounded-3xl p-8 border border-slate-200 dark:border-[#2E3340] shadow-xl transition-colors">
        {submitted ? (
          <div className="text-center">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white mb-2">
              Check Your Inbox
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              If an account exists with <strong className="text-cyan-500">{email}</strong>, we have sent a secure link to reset your password.
            </p>
            <div className="p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/40 text-left mb-6 text-xs text-cyan-800 dark:text-cyan-300">
              <p className="font-bold mb-1">Time Sensitive Link</p>
              <p className="text-[11px] opacity-80">
                The password reset link is valid for 30 minutes and can only be used once. If you don't see it, check your spam or junk folder.
              </p>
            </div>
            <Link
              to={`/auth/login?role=${role}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-xl text-xs shadow-cyan-glow transition-all"
            >
              <span>Return to Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div>
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto mb-3 shadow-sm text-cyan-500">
                <Mail className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
                Forgot Password?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your registered email address and we will send you a reset link
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{error}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Registered Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g. rahul@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl shadow-cyan-glow flex items-center justify-center gap-2 transition-all cursor-pointer mt-6 text-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <>
                    <span>Send Password Reset Link</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-[#2E3340] pt-4">
              Remember your password?{' '}
              <Link
                to={`/auth/login?role=${role}`}
                className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
