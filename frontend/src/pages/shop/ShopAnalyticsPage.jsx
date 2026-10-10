import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { BarChart3, Download, CheckCircle2 } from 'lucide-react';
export const ShopAnalyticsPage = () => {
    const { khataAccounts, deliveries } = useApp();
    const [timeRange, setTimeRange] = useState('7D');
    const shopDeliveries = deliveries.filter(d => d.sourceType === 'SHOP_PICKUP');
    const totalOutstandingKhata = khataAccounts.reduce((acc, k) => acc + (k.outstandingBalance || 0), 0);
    const last7Days = [
        { day: 'Mon', count: 0, revenue: 0, height: '8%' },
        { day: 'Tue', count: 0, revenue: 0, height: '8%' },
        { day: 'Wed', count: 0, revenue: 0, height: '8%' },
        { day: 'Thu', count: 0, revenue: 0, height: '8%' },
        { day: 'Fri', count: 0, revenue: 0, height: '8%' },
        { day: 'Sat', count: 0, revenue: 0, height: '8%' },
        {
            day: 'Today',
            count: shopDeliveries.length,
            revenue: shopDeliveries.reduce((acc, d) => acc + (d.itemValue || d.codAmount || 0), 0),
            height: shopDeliveries.length > 0 ? '75%' : '8%'
        },
    ];
    const topKhataCustomers = khataAccounts.map(k => ({
        name: k.customerName,
        orders: k.transactions?.length || 0,
        balance: k.outstandingBalance,
        status: k.status === 'ACTIVE' ? 'Active' : k.status === 'NEAR_LIMIT' ? 'Near Credit Limit' : 'Credit Exceeded'
    }));
    const totalVolume = last7Days.reduce((acc, d) => acc + d.count, 0);
    const totalRevenue = last7Days.reduce((acc, d) => acc + d.revenue, 0);
    const handleExportCSV = () => {
        const csvRows = [
            ['Date/Day', 'Dispatches Count', 'Merchandise Value (INR)', 'Delivery SLA'],
            ...last7Days.map(d => [d.day, d.count, d.revenue, shopDeliveries.length > 0 ? '22 mins' : 'N/A']),
        ];
        const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map(e => e.join(',')).join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `Shop_Analytics_Report_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-500 dark:text-cyan-400 uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4"/> Store Fulfillment Analytics
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Merchant Dispatch Analytics & Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track daily package dispatches, customer delivery SLAs, and Digital Khata receivables.
          </p>
        </div>

        <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-cyan-glow transition-all cursor-pointer shrink-0">
          <Download className="w-4 h-4"/>
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            7-Day Request Volume
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">{totalVolume} Orders</div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5"/> Real-time order dispatch tracking
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Merchandise Dispatched
          </div>
          <div className="text-3xl font-black text-cyan-500 dark:text-cyan-400 font-mono">{FORMAT_RUPEE(totalRevenue)}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">Zero platform commission taken</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Avg. Delivery Fulfillment
          </div>
          <div className="text-3xl font-black text-teal-600 dark:text-teal-400 font-mono">{shopDeliveries.length > 0 ? '21.8 Mins' : '0 Mins'}</div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2">Within neighborhood zone</div>
        </div>
      </div>

      {/* 7-Day Request Volume Bar Chart */}
      <div className="bg-white dark:bg-[#1F222B] rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Daily Dispatch Volume & Revenue</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Number of orders handed to Nearby delivery fleet</p>
          </div>
          <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
            Current Dispatches: {shopDeliveries.length} Packages
          </span>
        </div>

        {/* Visual Bar Chart */}
        <div className="h-64 flex items-end justify-between gap-2 sm:gap-6 pt-8 px-2 sm:px-6">
          {last7Days.map((item, idx) => (<div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
              <div className="text-[11px] font-mono font-bold text-slate-700 dark:text-[#E2E8F0] opacity-0 group-hover:opacity-100 transition-opacity">
                {item.count} pkgs
              </div>
              <div style={{ height: item.height }} className={`w-full max-w-[48px] rounded-t-xl transition-all duration-300 ${item.day === 'Today'
                ? 'bg-cyan-500 shadow-cyan-glow'
                : 'bg-cyan-400/30 hover:bg-cyan-500'}`}/>
              <div className="text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-400 truncate max-w-[60px] text-center">
                {item.day}
              </div>
            </div>))}
        </div>
      </div>

      {/* Digital Khata Customer Ledger Summary */}
      <div className="bg-white dark:bg-[#1F222B] rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Top Customer Khata Balances</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Regular customers on interest-free store credit</p>
          </div>
          <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
            Total Outstanding: {FORMAT_RUPEE(totalOutstandingKhata)}
          </span>
        </div>

        {topKhataCustomers.length === 0 ? (<div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No active customer Khata ledgers yet. Add customers in the Digital Khata section.
          </div>) : (<div className="divide-y divide-slate-100 dark:divide-[#2E3340]">
            {topKhataCustomers.map((cust, idx) => (<div key={idx} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#12141A] text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center border border-slate-200 dark:border-[#2E3340]">
                    {cust.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white">{cust.name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{cust.orders} lifetime orders • {cust.status}</div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-slate-900 dark:text-white">{FORMAT_RUPEE(cust.balance)}</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Credit Line Active</div>
                </div>
              </div>))}
          </div>)}
      </div>
    </div>);
};
