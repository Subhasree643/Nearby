import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { decodeJWT, decodeJWTHeader, getTokenExpirationRemaining, isTokenExpired, getStoredAccessToken } from '../../utils/jwt';
import { Key, Copy, Check, X, Clock } from 'lucide-react';
export const JWTInspectorModal = ({ isOpen, onClose }) => {
    const { currentUser, showToast } = useApp();
    const [copied, setCopied] = useState(false);
    const [remainingSecs, setRemainingSecs] = useState(0);
    const rawToken = getStoredAccessToken() || '';
    const header = decodeJWTHeader(rawToken);
    const payload = decodeJWT(rawToken);
    const expired = isTokenExpired(rawToken);
    useEffect(() => {
        if (!isOpen)
            return;
        const interval = setInterval(() => {
            if (rawToken) {
                setRemainingSecs(getTokenExpirationRemaining(rawToken));
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [isOpen, rawToken]);
    if (!isOpen || !import.meta.env.DEV)
        return null;
    const handleCopy = () => {
        if (rawToken) {
            navigator.clipboard?.writeText(rawToken);
            setCopied(true);
            showToast('info', 'JWT Bearer token copied to clipboard.');
            setTimeout(() => setCopied(false), 2000);
        }
    };
    const formatTime = (secs) => {
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = secs % 60;
        return `${h > 0 ? `${h}h ` : ''}${m}m ${s}s`;
    };
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#1F222B] w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-2xl p-6 sm:p-8 text-slate-900 dark:text-white relative transition-colors max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#12141A] transition-colors cursor-pointer">
          <X className="w-5 h-5"/>
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-500 flex items-center justify-center shadow-cyan-glow">
            <Key className="w-6 h-6"/>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-serif font-bold text-slate-900 dark:text-white">Active JWT Token Session</h2>
              <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border ${expired
            ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
            : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'}`}>
                {expired ? 'Expired' : 'Verified Valid ✓'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              RFC 7519 JSON Web Token attached to all platform API requests
            </p>
          </div>
        </div>

        {/* Token Expiry Banner */}
        <div className="mb-6 p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-cyan-500"/>
            <span className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              Token Validity Remaining: <strong className="font-mono text-cyan-600 dark:text-cyan-400">{formatTime(remainingSecs)}</strong>
            </span>
          </div>

          <div className="text-[11px] text-slate-500">
            Issued to: <strong className="text-slate-900 dark:text-white">{currentUser?.fullName} ({currentUser?.role})</strong>
          </div>
        </div>

        {/* Raw Token Box */}
        <div className="space-y-2 mb-6">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Encoded JWT String
            </label>
            <button onClick={handleCopy} className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500"/> : <Copy className="w-3.5 h-3.5"/>}
              <span>{copied ? 'Copied' : 'Copy Bearer Token'}</span>
            </button>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl font-mono text-[11px] break-all text-slate-800 dark:text-slate-300 select-all leading-relaxed max-h-24 overflow-y-auto">
            {rawToken || 'No active JWT token found.'}
          </div>
        </div>

        {/* Decoded Header & Payload Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Header */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Decoded Header (Algorithm & Type)
            </label>
            <pre className="p-3 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl font-mono text-[11px] text-cyan-600 dark:text-cyan-400 overflow-x-auto">
              {JSON.stringify(header || { alg: 'HS256', typ: 'JWT' }, null, 2)}
            </pre>
          </div>

          {/* Claims Payload */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Decoded Payload (User Claims)
            </label>
            <pre className="p-3 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl font-mono text-[11px] text-emerald-600 dark:text-emerald-400 overflow-x-auto">
              {JSON.stringify(payload || {}, null, 2)}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-[#2E3340] flex justify-end">
          <button onClick={onClose} className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-cyan-glow transition-all cursor-pointer">
            Close Inspector
          </button>
        </div>
      </div>
    </div>);
};
