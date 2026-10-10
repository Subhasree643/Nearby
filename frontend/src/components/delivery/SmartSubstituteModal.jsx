import React, { useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Sparkles, Check, X, ShieldCheck, Loader2 } from 'lucide-react';
export const SmartSubstituteModal = ({ orderId, isOpen, onClose }) => {
    const { showToast } = useApp();
    const [missingItem, setMissingItem] = useState('');
    const [loading, setLoading] = useState(false);
    const [suggestion, setSuggestion] = useState(null);
    if (!isOpen)
        return null;
    const handleNegotiate = async () => {
        if (!missingItem.trim())
            return;
        setLoading(true);
        try {
            const res = await api.suggestSubstitute(orderId, missingItem);
            if (res.success) {
                setSuggestion(res.data);
            }
        }
        catch (err) {
            showToast('error', 'Failed to negotiate substitute');
        }
        finally {
            setLoading(false);
        }
    };
    const handleApprove = async (status) => {
        if (!suggestion)
            return;
        try {
            await api.approveSubstitution(suggestion.id || 1, status);
            showToast(status === 'APPROVED' ? 'success' : 'info', status === 'APPROVED'
                ? 'Substitute approved! Delivery partner proceeding without calls.'
                : 'Substitute rejected.');
            onClose();
        }
        catch (e) {
            showToast('error', 'Error approving substitute');
        }
    };
    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#1F222B] w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-[#2E3340] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#2E3340]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5"/>
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                AI Smart Substitute Negotiator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Zero-call instant product swap with Gemini AI</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer">
            <X className="w-5 h-5"/>
          </button>
        </div>

        {!suggestion ? (<div className="py-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Missing / Out-of-Stock Item Name:
              </label>
              <input type="text" value={missingItem} onChange={(e) => setMissingItem(e.target.value)} placeholder="e.g. Dolo 650mg, Nandini Toned Milk 500ml, Atta Bread..." className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-2xl p-3.5 text-sm text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-cyan-500 focus:outline-none placeholder-slate-400"/>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              💡 Gemini AI will check identical formulation, bio-equivalence, and price difference to generate a 1-tap customer approval card.
            </p>

            <button onClick={handleNegotiate} disabled={!missingItem.trim() || loading} className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white font-bold rounded-2xl shadow-cyan-glow flex items-center justify-center gap-2 text-sm transition-all cursor-pointer">
              {loading ? (<>
                  <Loader2 className="w-4 h-4 animate-spin"/>
                  <span>Analyzing Chemical Equivalence...</span>
                </>) : (<>
                  <Sparkles className="w-4 h-4"/>
                  <span>Find Bio-Equivalent Substitute</span>
                </>)}
            </button>
          </div>) : (<div className="py-6 space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4"/>
                  100% Match Found
                </span>
                <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-300">
                  {suggestion.priceDiff < 0 ? `₹${Math.abs(suggestion.priceDiff)} Cheaper` : 'Equal Price'}
                </span>
              </div>

              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  {suggestion.suggestedItem}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {suggestion.reason}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={() => handleApprove('REJECTED')} className="flex-1 py-3 bg-slate-100 dark:bg-[#282C37] hover:bg-slate-200 dark:hover:bg-[#323745] text-slate-700 dark:text-slate-300 font-bold rounded-2xl text-xs transition-colors cursor-pointer">
                Reject & Cancel Item
              </button>
              <button onClick={() => handleApprove('APPROVED')} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-md text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer">
                <Check className="w-4 h-4"/>
                <span>1-Tap Approve Swap</span>
              </button>
            </div>
          </div>)}
      </div>
    </div>);
};
