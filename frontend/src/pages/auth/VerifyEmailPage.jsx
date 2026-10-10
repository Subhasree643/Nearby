import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, Sun, Moon } from 'lucide-react';

export const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { isDark, toggleTheme } = useTheme();

  const [status, setStatus] = useState('VERIFYING'); // 'VERIFYING' | 'SUCCESS' | 'ERROR'
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('ERROR');
      setMessage('Missing verification token in the link.');
      return;
    }

    const verify = async () => {
      try {
        const res = await api.verifyEmail(token);
        if (res && res.success) {
          setStatus('SUCCESS');
          setMessage(res.message || 'Your email address has been successfully verified! You may now sign in.');
        } else {
          setStatus('ERROR');
          setMessage(res?.message || 'Verification link is invalid or has expired.');
        }
      } catch (err) {
        setStatus('ERROR');
        setMessage(err?.message || 'Verification failed. Please try again later.');
      }
    };

    verify();
  }, [token]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-md w-full mx-auto mb-6 flex items-center justify-end">
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1F222B] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-400 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-cyan-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>

      <div className="max-w-md w-full mx-auto bg-white dark:bg-[#1F222B] rounded-3xl p-8 border border-slate-200 dark:border-[#2E3340] shadow-xl text-center transition-colors">
        {status === 'VERIFYING' && (
          <div className="py-6">
            <Loader2 className="w-12 h-12 text-cyan-500 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">
              Verifying Your Email...
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Please wait while we confirm your email activation link.
            </p>
          </div>
        )}

        {status === 'SUCCESS' && (
          <div className="py-4">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white mb-2">
              Email Verified!
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              {message}
            </p>
            <Link
              to="/auth/login"
              className="w-full inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-xl text-xs shadow-cyan-glow transition-all"
            >
              <span>Proceed to Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {status === 'ERROR' && (
          <div className="py-4">
            <div className="w-16 h-16 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white mb-2">
              Verification Failed
            </h2>
            <p className="text-xs text-rose-600 dark:text-rose-400 mb-6 leading-relaxed">
              {message}
            </p>
            <Link
              to="/auth/login"
              className="w-full inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-xl text-xs shadow-cyan-glow transition-all"
            >
              <span>Back to Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
