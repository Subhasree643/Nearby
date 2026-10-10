import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Store, ArrowUpRight, ArrowDownLeft, AlertCircle, Lock, Wallet, FileText, Clock, Hourglass } from 'lucide-react';
export const MyKhataPage = () => {
    const { khataAccounts, recordKhataPayment } = useApp();
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [settleModalOpen, setSettleModalOpen] = useState(false);
    const [settleAmount, setSettleAmount] = useState(500);
    const [paymentMode, setPaymentMode] = useState('UPI (Google Pay)');
    const totalOutstanding = khataAccounts.reduce((acc, k) => acc + k.outstandingBalance, 0);
    const totalCreditLimit = khataAccounts.reduce((acc, k) => acc + k.creditLimit, 0);
    const availableCredit = totalCreditLimit - totalOutstanding;
    const currentAccount = khataAccounts.find((k) => k.id === selectedAccount);
    const handleOpenSettle = (accId, balance) => {
        setSelectedAccount(accId);
        setSettleAmount(balance);
        setSettleModalOpen(true);
    };
    const handleConfirmSettle = (e) => {
        e.preventDefault();
        if (!selectedAccount || settleAmount <= 0)
            return;
        recordKhataPayment(selectedAccount, Number(settleAmount), paymentMode, 'Customer Self Settle via UPI');
        setSettleModalOpen(false);
    };
    const calculateDueStatus = (dueDateStr) => {
        if (!dueDateStr)
            return { label: '30 Days Cycle', isOverdue: false, daysLeft: 15 };
        const due = new Date(dueDateStr).getTime();
        const today = new Date('2026-10-02').getTime();
        const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
            return { label: `Overdue by ${Math.abs(diffDays)} days`, isOverdue: true, daysLeft: diffDays };
        }
        else if (diffDays === 0) {
            return { label: 'Due Today', isOverdue: false, daysLeft: 0 };
        }
        else {
            return { label: `Due in ${diffDays} days (${dueDateStr})`, isOverdue: false, daysLeft: diffDays };
        }
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 transition-colors">
      {/* Header Banner - Cyan / Slate Theme */}
      <div className="bg-[#12141A] text-white p-6 sm:p-8 rounded-3xl border border-[#2E3340] shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider mb-1">
              <Wallet className="w-4 h-4 text-cyan-400"/> Digital Khata • Trusted Local Credit
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              My Shop Credit Accounts
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Pay monthly for regular deliveries from your neighborhood Kirana stores, pharmacies, and bakeries. Each account has a customized time limit and billing cycle.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Total Outstanding</div>
              <div className="text-2xl font-bold text-white font-mono">{FORMAT_RUPEE(totalOutstanding)}</div>
            </div>
            <div className="h-10 w-px bg-white/10"/>
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Available Credit</div>
              <div className="text-2xl font-bold text-cyan-400 font-mono">{FORMAT_RUPEE(availableCredit)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Shop Credit Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {khataAccounts.map((account) => {
            const usagePercent = Math.min(100, Math.round((account.outstandingBalance / account.creditLimit) * 100));
            const dueStatus = calculateDueStatus(account.dueDate);
            return (<div key={account.id} className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 border border-slate-200 dark:border-[#2E3340] shadow-sm hover:shadow-md transition-all space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 flex items-center justify-center font-bold text-lg shrink-0">
                    <Store className="w-6 h-6"/>
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white leading-tight">{account.shopName}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{account.shopCategory} • {account.shopAddress}</p>
                  </div>
                </div>

                <StatusBadge status={account.status} size="sm"/>
              </div>

              {/* Time Limit & Due Date Badge */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] text-xs">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-cyan-500"/>
                  <span>Cycle: {account.billingCycleDays || 30} Days</span>
                </div>

                <div className="flex items-center gap-1">
                  <Hourglass className="w-3.5 h-3.5 text-amber-500"/>
                  <span className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${dueStatus.isOverdue
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                    : dueStatus.daysLeft <= 3
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'}`}>
                    {dueStatus.label}
                  </span>
                </div>
              </div>

              {/* Outstanding vs Limit */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Outstanding Balance:</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm font-mono">
                    {FORMAT_RUPEE(account.outstandingBalance)}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2.5 bg-slate-100 dark:bg-[#12141A] rounded-full overflow-hidden border border-slate-200 dark:border-[#2E3340]">
                  <div className={`h-full rounded-full transition-all ${usagePercent >= 90
                    ? 'bg-rose-500'
                    : usagePercent >= 75
                        ? 'bg-amber-500'
                        : 'bg-cyan-500'}`} style={{ width: `${usagePercent}%` }}/>
                </div>

                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Credit Limit: {FORMAT_RUPEE(account.creditLimit)}</span>
                  <span>{usagePercent}% utilized</span>
                </div>
              </div>

              {/* Status Warning if blocked/near limit */}
              {account.status === 'BLOCKED' && (<div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0 text-rose-500"/>
                  <span>Credit limit reached or bill overdue. Please settle balance to resume ordering.</span>
                </div>)}

              {account.status === 'NEAR_LIMIT' && (<div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-600 dark:text-amber-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-500"/>
                  <span>Approaching credit limit. Grace period: {account.gracePeriodDays || 5} days.</span>
                </div>)}

              {/* Actions */}
              <div className="pt-2 border-t border-slate-100 dark:border-[#2E3340] flex items-center justify-between gap-3">
                <button type="button" onClick={() => setSelectedAccount(account.id)} className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer">
                  <FileText className="w-3.5 h-3.5"/> View Ledger Statement
                </button>

                {account.outstandingBalance > 0 && (<button type="button" onClick={() => handleOpenSettle(account.id, account.outstandingBalance)} className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold shadow-cyan-glow transition-all cursor-pointer">
                    Pay via UPI
                  </button>)}
              </div>
            </div>);
        })}
      </div>

      {/* Transaction Statement Modal */}
      <Modal isOpen={Boolean(selectedAccount && !settleModalOpen)} onClose={() => setSelectedAccount(null)} title="Khata Ledger Statement" subtitle={currentAccount?.shopName} maxWidth="lg">
        {currentAccount && (<div className="space-y-4">
            <div className="p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl flex items-center justify-between">
              <div>
                <div className="text-xs text-cyan-700 dark:text-cyan-300 font-semibold">Current Outstanding</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
                  {FORMAT_RUPEE(currentAccount.outstandingBalance)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-cyan-700 dark:text-cyan-300 font-semibold">Billing Time Limit</div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {currentAccount.billingCycleDays || 30} Days Cycle (Due: {currentAccount.dueDate})
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#2E3340] max-h-72 overflow-y-auto">
              {currentAccount.transactions.map((tx) => (<div key={tx.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${tx.type === 'DEBIT' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                      {tx.type === 'DEBIT' ? <ArrowUpRight className="w-4 h-4"/> : <ArrowDownLeft className="w-4 h-4"/>}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{tx.description}</div>
                      <div className="text-[11px] text-slate-400">{tx.date}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`font-bold font-mono ${tx.type === 'DEBIT' ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {tx.type === 'DEBIT' ? `+ ${FORMAT_RUPEE(tx.amount)}` : `- ${FORMAT_RUPEE(tx.amount)}`}
                    </div>
                    <div className="text-[10px] text-slate-400">Bal: {FORMAT_RUPEE(tx.balanceAfter)}</div>
                  </div>
                </div>))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#2E3340] flex justify-end">
              <button type="button" onClick={() => setSelectedAccount(null)} className="px-4 py-2 bg-slate-100 dark:bg-[#12141A] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer">
                Close Statement
              </button>
            </div>
          </div>)}
      </Modal>

      {/* Settle Khata Payment Modal */}
      <Modal isOpen={settleModalOpen} onClose={() => setSettleModalOpen(false)} title="Settle Outstanding Khata" subtitle={currentAccount?.shopName}>
        <form onSubmit={handleConfirmSettle} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Payment Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <input type="number" min={1} max={currentAccount?.outstandingBalance || 10000} value={settleAmount} onChange={(e) => setSettleAmount(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-lg font-bold font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={() => setSettleAmount(currentAccount?.outstandingBalance || 0)} className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-md cursor-pointer">
                Full Balance ({FORMAT_RUPEE(currentAccount?.outstandingBalance || 0)})
              </button>
              <button type="button" onClick={() => setSettleAmount(500)} className="text-[11px] font-bold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-[#12141A] px-2.5 py-1 rounded-md cursor-pointer">
                ₹500 Partial
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Payment Method</label>
            <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
              <option>UPI (Google Pay / PhonePe)</option>
              <option>Direct Store Counter Cash</option>
              <option>IMPS / Net Banking</option>
            </select>
          </div>

          <button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 rounded-xl shadow-cyan-glow text-xs transition-all cursor-pointer">
            Confirm & Settle ₹{settleAmount.toLocaleString()}
          </button>
        </form>
      </Modal>
    </div>);
};
