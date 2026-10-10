import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { DollarSign, Banknote, TrendingUp, CheckCircle2, Sparkles } from 'lucide-react';
export const EarningsCODPage = () => {
    const { currentUser, agentEarnings, codReconciliations, submitAgentRemittance, deliveries } = useApp();
    const [period, setPeriod] = useState('TODAY');
    const [remitModalOpen, setRemitModalOpen] = useState(false);
    const [remitAmount, setRemitAmount] = useState(0);
    const [txRef, setTxRef] = useState('');
    // Agent COD record
    const agentCod = codReconciliations.find((r) => r.agentId === currentUser?.id) || codReconciliations[0];
    const agentCompletedDeliveries = deliveries.filter((d) => (d.agentId === currentUser?.id || !d.agentId) && d.status === 'DELIVERED');
    const totalCalculatedEarnings = agentEarnings.reduce((acc, e) => acc + e.total, 0) +
        agentCompletedDeliveries.reduce((sum, d) => sum + Math.round((d.fare?.total || 70) * 0.8), 0);
    const totalTips = agentEarnings.reduce((acc, e) => acc + (e.tip || 0), 0);
    const completedDropsCount = agentCompletedDeliveries.length || agentEarnings.length;
    const currentTotal = totalCalculatedEarnings;
    const handleConfirmRemittance = async (e) => {
        e.preventDefault();
        if (remitAmount <= 0)
            return;
        const refNumber = txRef || `UTR-${Date.now().toString().slice(-8)}`;
        try {
            await api.submitAgentCodRemit({
                amount: Number(remitAmount),
                utrNumber: refNumber,
                paymentApp: 'UPI'
            });
        } catch (err) {
            console.warn('Backend COD remit sync notice:', err.message);
        }
        submitAgentRemittance(agentCod?.agentId || currentUser?.id, Number(remitAmount), refNumber);
        setRemitModalOpen(false);
        setTxRef('');
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 text-white p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-teal-200 uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4 text-teal-300"/> Payouts & COD Cash Remittance
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Earnings & Daily COD Settlement
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-xl">
            Track daily drop payouts, incentives, tips, and reconcile cash collections before end-of-day bank deposits.
          </p>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-xs font-bold shrink-0">
          {['TODAY', 'WEEK', 'MONTH'].map((p) => (<button key={p} onClick={() => setPeriod(p)} className={`px-4 py-2 rounded-xl transition-all capitalize cursor-pointer ${period === p ? 'bg-white text-teal-950 shadow-sm font-black' : 'text-teal-100 hover:text-white'}`}>
              {p.toLowerCase()}
            </button>))}
        </div>
      </div>

      {/* Earnings Overview Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Total {period.toLowerCase()} Payout
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">{FORMAT_RUPEE(currentTotal)}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-2 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-teal-500"/> Dynamic ledger settlement
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Customer Tips & Bonuses
          </div>
          <div className="text-3xl font-black text-cyan-600 dark:text-cyan-400 font-mono">{FORMAT_RUPEE(totalTips)}</div>
          <div className="text-xs text-cyan-600 dark:text-cyan-400 font-semibold mt-2 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5"/> 100% credited directly to wallet
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Completed Drops
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">
            {completedDropsCount} Drops
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5"/> 100% Customer OTP verified
          </div>
        </div>
      </div>

      {/* COD RECONCILIATION SECTION */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Cash on Delivery (COD) Reconciliation</h2>
              <StatusBadge status={agentCod?.status || 'MATCHED'} size="sm"/>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              System-calculated cash collected from deliveries vs amount remitted to Nearby Ops
            </p>
          </div>

          {agentCod && agentCod.discrepancy > 0 && (<button onClick={() => {
                setRemitAmount(agentCod.discrepancy);
                setRemitModalOpen(true);
            }} className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-sm text-xs cursor-pointer">
              <Banknote className="w-4 h-4"/>
              <span>Submit COD Remittance (₹{agentCod.discrepancy.toLocaleString()})</span>
            </button>)}
        </div>

        {agentCod && (<div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">System Calculated COD Collected</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">
                {FORMAT_RUPEE(agentCod.systemCalculatedCod)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Across {agentCod.totalOrdersDelivered} delivered orders</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Total Remitted to Platform</div>
              <div className="text-2xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                {FORMAT_RUPEE(agentCod.remittedCod)}
              </div>
              <div className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold mt-1">
                Last Remitted: {agentCod.lastRemittanceDate || 'Today 12:00'}
              </div>
            </div>

            <div className={`p-5 rounded-2xl border ${agentCod.discrepancy > 0
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/40 text-amber-900 dark:text-amber-200'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200'}`}>
              <div className="text-xs font-bold uppercase">
                {agentCod.discrepancy > 0 ? 'Pending Remittance Discrepancy' : 'Reconciliation Status'}
              </div>
              <div className="text-2xl font-black font-mono mt-1">
                {agentCod.discrepancy > 0 ? `-${FORMAT_RUPEE(agentCod.discrepancy)}` : '₹0 (Matched ✓)'}
              </div>
              <div className="text-[11px] mt-1 font-semibold">
                {agentCod.discrepancy > 0
                ? 'Please remit before 10 PM cutoff'
                : 'All cash receipts verified with ops team'}
              </div>
            </div>
          </div>)}
      </div>

      {/* Per-Delivery Earnings Ledger */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wider">
          Per-Delivery Earnings Breakdown
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-[#2E3340]">
          {agentEarnings.map((item) => (<div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{item.itemDescription}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">#{item.orderId}</span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                  <span>Base Payout: {FORMAT_RUPEE(item.basePayout)}</span>
                  <span>•</span>
                  <span>Distance: {FORMAT_RUPEE(item.distancePayout)}</span>
                  {item.priorityBonus > 0 && <span className="text-amber-600 dark:text-amber-400 font-bold">• Priority: +{FORMAT_RUPEE(item.priorityBonus)}</span>}
                  {item.tip > 0 && <span className="text-emerald-600 dark:text-emerald-400 font-bold">• Tip: +{FORMAT_RUPEE(item.tip)}</span>}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-base font-black text-teal-600 dark:text-teal-400 font-mono">{FORMAT_RUPEE(item.total)}</div>
                <div className="text-[11px] text-slate-400">{item.timestamp}</div>
              </div>
            </div>))}
        </div>
      </div>

      {/* Submit Remittance Modal */}
      <Modal isOpen={remitModalOpen} onClose={() => setRemitModalOpen(false)} title="Submit COD Cash Remittance" subtitle="Settle collected cash to Nearby Platform Account">
        <form onSubmit={handleConfirmRemittance} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Remittance Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <input type="number" required min={1} value={remitAmount} onChange={(e) => setRemitAmount(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-lg font-black font-mono text-teal-600 dark:text-teal-400 focus:outline-none focus:border-cyan-500"/>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Remittance Method
            </label>
            <select className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">UPI Transfer to nearby.settle@icici</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Branch Counter Cash Deposit (HDFC Indiranagar)</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">IMPS to Nearby Logistics Ops Pvt Ltd</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              UPI Ref / Deposit Slip Number
            </label>
            <input type="text" required value={txRef} onChange={(e) => setTxRef(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
          </div>

          <button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl shadow-sm text-xs cursor-pointer">
            Confirm Remittance of ₹{remitAmount.toLocaleString()}
          </button>
        </form>
      </Modal>
    </div>);
};
