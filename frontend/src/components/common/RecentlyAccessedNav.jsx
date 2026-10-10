import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { History, ChevronRight, X, Clock } from 'lucide-react';
const ROUTE_NAME_MAP = {
    '/customer': 'Home Dashboard',
    '/customer/send': 'Send Parcel',
    '/customer/errands': 'Multi-Stop Errands',
    '/customer/tracking': 'Live GPS Tracking',
    '/customer/orders': 'Order History',
    '/customer/khata': 'Digital Khata',
    '/customer/profile': 'Customer Profile',
    '/agent': 'Trip Radar Dashboard',
    '/agent/active': 'Active Trip Telemetry',
    '/agent/batch': 'Batch Route View',
    '/agent/preferred-shops': 'Preferred Shops',
    '/agent/earnings': 'Earnings & COD',
    '/agent/profile': 'Rider Profile',
    '/shop': 'Merchant Store Dashboard',
    '/shop/create-request': 'New Delivery Dispatch',
    '/shop/khata': 'Merchant Digital Khata',
    '/shop/analytics': 'Store Analytics',
    '/shop/settings': 'Shop Settings',
    '/admin': 'Operations Control Tower',
    '/admin/users': 'User Management Hub',
    '/admin/insights': 'Smart Insights AI',
    '/admin/approvals': 'KYC Partner Approvals',
    '/admin/requests': 'Dispatches & Logistics',
    '/admin/financials': 'COD Financial Ledger',
    '/admin/complaints': 'Complaints Hub',
    '/admin/settings': 'Admin Settings'
};
export const RecentlyAccessedNav = () => {
    const location = useLocation();
    const [open, setOpen] = useState(false);
    const [history, setHistory] = useState(() => {
        try {
            const saved = localStorage.getItem('nearby_recently_accessed');
            return saved ? JSON.parse(saved) : [];
        }
        catch {
            return [];
        }
    });
    // Track route changes
    useEffect(() => {
        const currentPath = location.pathname;
        if (currentPath === '/' || currentPath.startsWith('/auth'))
            return;
        const title = ROUTE_NAME_MAP[currentPath] || currentPath.replace('/', '').replace(/-/g, ' ').toUpperCase();
        setHistory((prev) => {
            const filtered = prev.filter((item) => item.path !== currentPath);
            const updated = [{ path: currentPath, title, timestamp: Date.now() }, ...filtered].slice(0, 6);
            try {
                localStorage.setItem('nearby_recently_accessed', JSON.stringify(updated));
            }
            catch { }
            return updated;
        });
    }, [location.pathname]);
    if (history.length === 0)
        return null;
    return (<div className="relative">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1F222B] dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-[#2E3340] transition-all cursor-pointer shadow-xs" title="Recently accessed pages">
        <History className="w-3.5 h-3.5 text-cyan-500"/>
        <span className="hidden lg:inline">Recent</span>
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"/>
      </button>

      {/* Flyout Dropdown */}
      {open && (<>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)}/>
          <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-[#1F222B] rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-xl z-50 p-3 space-y-2 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100 dark:border-[#2E3340]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-cyan-500"/>
                <span>Recently Accessed</span>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg">
                <X className="w-3.5 h-3.5"/>
              </button>
            </div>

            <div className="space-y-1">
              {history.map((item, idx) => (<Link key={idx} to={item.path} onClick={() => setOpen(false)} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#12141A] transition-colors group text-xs">
                  <div className="min-w-0 pr-2">
                    <div className="font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-cyan-500 transition-colors">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">{item.path}</div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-500 transition-colors shrink-0"/>
                </Link>))}
            </div>
          </div>
        </>)}
    </div>);
};
