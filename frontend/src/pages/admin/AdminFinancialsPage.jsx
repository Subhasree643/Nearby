import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { DollarSign, CheckCircle2, FileSearch } from 'lucide-react';
export const AdminFinancialsPage = () => {
    const { codReconciliations, showToast } = useApp();
    const [investigateModalOpen, setInvestigateModalOpen] = useState(false);
    const [targetAgent, setTargetAgent] = useState(null);
    const [auditNote, setAuditNote] = useState('');
    const totalSystemCod = codReconciliations.reduce((acc, r) => acc + r.systemCalculatedCod, 0);
    const totalDiscrepancy = codReconciliations.reduce((acc, r) => acc + r.discrepancy, 0);
    const handleOpenInvestigate = (agent) => {
        setTargetAgent(agent);
        setAuditNote('');
        setInvestigateModalOpen(true);
    };
    const handleConfirmAudit = (e) => {
        e.preventDefault();
        showToast('success', `Investigation note logged for rider ${targetAgent?.agentName}. Settlement ticket opened.`, 'Audit Logged');
        setInvestigateModalOpen(false);
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 text-white p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-teal-200 uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4 text-teal-300"/> City-wide Cash Management & Audit
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Agent COD Reconciliation Desk
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-xl">
            Audit daily Cash on Delivery collections across all active delivery riders. Identify discrepancies between system trip records and bank deposits.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
          <div>
            <div className="text-[11px] text-teal-200 uppercase font-semibold">Total System COD</div>
            <div className="text-xl font-black text-white font-mono">{FORMAT_RUPEE(totalSystemCod)}</div>
          </div>
          <div className="h-10 w-px bg-white/20"/>
          <div>
            <div className="text-[11px] text-teal-200 uppercase font-semibold">Total Pending Remittance</div>
            <div className="text-xl font-black text-amber-300 font-mono">{FORMAT_RUPEE(totalDiscrepancy)}</div>
          </div>
        </div>
      </div>

      {/* COD Reconciliation Table */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Rider COD Settlement Ledger</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Real-time comparison of collected vs deposited cash</p>
          </div>
        </div>

        {codReconciliations.length === 0 ? (<div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
            <p className="font-bold text-slate-700 dark:text-slate-300">No active COD reconciliation records</p>
            <p>Cash-on-delivery settlements between delivery riders and platform bank deposits will appear here.</p>
          </div>) : (<div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-[#2E3340] pb-3">
                  <th className="pb-3">Delivery Partner</th>
                  <th className="pb-3">Vehicle & Phone</th>
                  <th className="pb-3">Orders Delivered</th>
                  <th className="pb-3">System Calculated COD</th>
                  <th className="pb-3">Total Remitted</th>
                  <th className="pb-3">Discrepancy (Due)</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Audit Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
                {codReconciliations.map((record) => (<tr key={record.agentId} className="hover:bg-slate-50 dark:hover:bg-[#282C37]/50 transition-colors">
                    <td className="py-4">
                      <div className="font-bold text-sm text-slate-900 dark:text-white">{record.agentName}</div>
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">★ {record.trustScore} Trust Score</div>
                    </td>
                    <td className="py-4">
                      <div className="font-mono text-slate-800 dark:text-slate-200 font-bold">{record.vehicleNo}</div>
                      <div className="text-slate-400 text-[11px]">+91 {record.agentPhone}</div>
                    </td>
                    <td className="py-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                      {record.totalOrdersDelivered} Drops
                    </td>
                    <td className="py-4 font-mono font-bold text-slate-900 dark:text-white">
                      {FORMAT_RUPEE(record.systemCalculatedCod)}
                    </td>
                    <td className="py-4 font-mono font-bold text-teal-600 dark:text-teal-400">
                      {FORMAT_RUPEE(record.remittedCod)}
                    </td>
                    <td className="py-4">
                      {record.discrepancy > 0 ? (<span className="font-mono font-black text-rose-600 dark:text-rose-400 text-sm">
                          -{FORMAT_RUPEE(record.discrepancy)}
                        </span>) : (<span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          ₹0 (Matched ✓)
                        </span>)}
                    </td>
                    <td className="py-4">
                      <StatusBadge status={record.status} size="sm"/>
                    </td>
                    <td className="py-4 text-right">
                      {record.discrepancy > 0 ? (<button type="button" onClick={() => handleOpenInvestigate(record)} className="px-3.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800/40 text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                          <FileSearch className="w-3.5 h-3.5"/>
                          <span>Investigate</span>
                        </button>) : (<span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5"/> Reconciled
                        </span>)}
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </div>

      {/* Investigate Modal */}
      <Modal isOpen={investigateModalOpen} onClose={() => setInvestigateModalOpen(false)} title="Investigate COD Discrepancy" subtitle={targetAgent ? `${targetAgent.agentName} (${targetAgent.vehicleNo})` : ''}>
        {targetAgent && (<form onSubmit={handleConfirmAudit} className="space-y-4">
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800/40 text-xs space-y-1">
              <div className="text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider">Unremitted Cash Balance</div>
              <div className="text-2xl font-black text-amber-950 dark:text-amber-300 font-mono">
                {FORMAT_RUPEE(targetAgent.discrepancy)}
              </div>
              <p className="text-amber-800 dark:text-amber-300/90 text-[11px]">
                Calculated from {targetAgent.totalOrdersDelivered} cash-on-delivery orders.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Investigation Audit Notes & Resolution <span className="text-rose-500">*</span>
              </label>
              <textarea rows={3} required value={auditNote} onChange={(e) => setAuditNote(e.target.value)} placeholder="e.g. Rider confirmed cash will be deposited at Indiranagar HDFC branch by 7 PM..." className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
            </div>

            <button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl shadow-sm text-xs cursor-pointer">
              Log Audit Note & Open Follow-up
            </button>
          </form>)}
      </Modal>
    </div>);
};
