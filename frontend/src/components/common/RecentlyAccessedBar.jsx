import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { History, Package, Store, Compass, ArrowUpRight, Clock } from 'lucide-react';
export const RecentlyAccessedBar = () => {
    const [recents, setRecents] = useState([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    useEffect(() => {
        const fetchRecents = async () => {
            try {
                setLoading(true);
                const res = await api.getRecentlyAccessed();
                if (res.success && res.data?.length > 0) {
                    setRecents(res.data);
                }
                else {
                    setRecents([]);
                }
            }
            catch (e) {
                setRecents([]);
            }
            finally {
                setLoading(false);
            }
        };
        fetchRecents();
    }, []);
    if (recents.length === 0)
        return null;
    return (<div className="w-full bg-white dark:bg-[#1F222B] rounded-2xl p-5 border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-500/20">
            <History className="w-4 h-4"/>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#E2E8F0] tracking-tight">
              Recently Accessed
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Quick jump to your recent orders & partner stores</p>
          </div>
        </div>

        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1 bg-slate-100 dark:bg-[#12141A] px-2.5 py-1 rounded-full border border-slate-200 dark:border-[#2E3340]">
          <Clock className="w-3 h-3 text-cyan-500 dark:text-cyan-400"/>
          Live Sync
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {recents.slice(0, 3).map((item) => (<button key={item.id} onClick={() => navigate(item.route_url)} className="group flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-[#12141A] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/40 transition-all text-left cursor-pointer">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
                {item.item_type === 'order' ? (<Package className="w-4 h-4"/>) : item.item_type === 'shop' ? (<Store className="w-4 h-4"/>) : (<Compass className="w-4 h-4"/>)}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-[#E2E8F0] truncate group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
                  {item.item_title}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {item.item_subtitle || 'View details'}
                </div>
              </div>
            </div>

            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-500 dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"/>
          </button>))}
      </div>
    </div>);
};
