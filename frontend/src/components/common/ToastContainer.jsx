import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X, RotateCcw } from 'lucide-react';
export const ToastContainer = () => {
    const { toasts, dismissToast } = useApp();
    if (toasts.length === 0)
        return null;
    return (<div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4">
      {toasts.map((toast) => {
            let borderAndBg = 'bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] text-slate-900 dark:text-slate-100 shadow-xl';
            let icon = <Info className="w-5 h-5 text-cyan-500 shrink-0"/>;
            if (toast.type === 'success') {
                borderAndBg = 'bg-white dark:bg-[#1F222B] border-l-4 border-l-emerald-500 border-slate-200 dark:border-[#2E3340] text-slate-900 dark:text-slate-100 shadow-xl';
                icon = <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0"/>;
            }
            else if (toast.type === 'error') {
                borderAndBg = 'bg-white dark:bg-[#1F222B] border-l-4 border-l-rose-500 border-slate-200 dark:border-[#2E3340] text-slate-900 dark:text-slate-100 shadow-xl';
                icon = <AlertCircle className="w-5 h-5 text-rose-500 shrink-0"/>;
            }
            else if (toast.type === 'warning') {
                borderAndBg = 'bg-white dark:bg-[#1F222B] border-l-4 border-l-cyan-500 border-slate-200 dark:border-[#2E3340] text-slate-900 dark:text-slate-100 shadow-xl';
                icon = <AlertTriangle className="w-5 h-5 text-cyan-500 shrink-0"/>;
            }
            else if (toast.type === 'info') {
                borderAndBg = 'bg-white dark:bg-[#1F222B] border-l-4 border-l-cyan-500 border-slate-200 dark:border-[#2E3340] text-slate-900 dark:text-slate-100 shadow-xl';
                icon = <Info className="w-5 h-5 text-cyan-500 shrink-0"/>;
            }
            return (<div key={toast.id} className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl transition-all duration-300 transform translate-y-0 opacity-100 ${borderAndBg}`}>
            {icon}
            <div className="flex-1 min-w-0">
              {toast.title && <h4 className="font-bold text-sm leading-tight text-slate-900 dark:text-white">{toast.title}</h4>}
              <p className="text-xs text-slate-600 dark:text-[#E2E8F0] mt-0.5 leading-relaxed">{toast.message}</p>
            </div>

            {toast.onUndo && (<button onClick={() => {
                        toast.onUndo?.();
                        dismissToast(toast.id);
                    }} className="shrink-0 flex items-center gap-1 px-3 py-1 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-xs font-bold shadow-cyan-glow transition-all cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5"/>
                <span>{toast.undoLabel || 'Undo'}</span>
              </button>)}

            <button onClick={() => dismissToast(toast.id)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-[#12141A] transition-colors cursor-pointer">
              <X className="w-4 h-4"/>
            </button>
          </div>);
        })}
    </div>);
};
