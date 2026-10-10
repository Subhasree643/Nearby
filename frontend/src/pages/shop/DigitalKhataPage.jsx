import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { CreditCard, UserPlus, MessageCircle, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
export const DigitalKhataPage = () => {
    const { khataAccounts, addCustomerToKhata, recordKhataPayment, showToast } = useApp();
    const [addCustomerModalOpen, setAddCustomerModalOpen] = useState(false);
    const [newCustName, setNewCustName] = useState('');
    const [newCustPhone, setNewCustPhone] = useState('');
    const [newCustLimit, setNewCustLimit] = useState(5000);
    const [newCustCycle, setNewCustCycle] = useState(30);
    // Record Payment Modal
    const [recordPayModalOpen, setRecordPayModalOpen] = useState(false);
    const [targetKhataId, setTargetKhataId] = useState('');
    const [payAmount, setPayAmount] = useState(1000);
    const [payMode, setPayMode] = useState('UPI (Store QR)');
    // Statement Drawer Modal
    const [statementAccount, setStatementAccount] = useState(null);
    const totalKhataBilled = khataAccounts.reduce((acc, k) => acc + k.outstandingBalance, 0);
    const handleAddCustomer = (e) => {
        e.preventDefault();
        if (!newCustName || !newCustPhone)
            return;
        addCustomerToKhata(newCustName, newCustPhone, Number(newCustLimit), Number(newCustCycle));
        setAddCustomerModalOpen(false);
        setNewCustName('');
        setNewCustPhone('');
    };
    const handleOpenPayment = (khataId, balance) => {
        setTargetKhataId(khataId);
        setPayAmount(balance);
        setRecordPayModalOpen(true);
    };
    const handleConfirmPayment = (e) => {
        e.preventDefault();
        if (!targetKhataId || payAmount <= 0)
            return;
        recordKhataPayment(targetKhataId, Number(payAmount), payMode, 'Shop Counter Settle');
        setRecordPayModalOpen(false);
    };
    const handleSendReminder = (customerName, phone, balance, dueDate) => {
        showToast('success', `Sent WhatsApp reminder for ${FORMAT_RUPEE(balance)} (Due: ${dueDate || 'Within 5 days'}) to ${customerName} (+91 ${phone})`, 'Reminder Sent');
    };
    const calculateDueStatus = (dueDateStr) => {
        if (!dueDateStr)
            return { label: '30 Days Cycle', isOverdue: false };
        const due = new Date(dueDateStr).getTime();
        const today = new Date('2026-09-03').getTime();
        const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
            return { label: `Overdue (${Math.abs(diffDays)}d)`, isOverdue: true };
        }
        else if (diffDays <= 3) {
            return { label: `Due in ${diffDays}d`, isOverdue: false, isNear: true };
        }
        else {
            return { label: `Due on ${dueDateStr}`, isOverdue: false };
        }
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-cyan-800 text-white p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-teal-200 uppercase tracking-wider mb-1">
            <CreditCard className="w-4 h-4 text-teal-300"/> Merchant Credit Ledger Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Digital Khata (Merchant Ledger)
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-xl">
            Extend customizable credit time limits (15, 30, or 45 days) to regular customers. Allow phone/WhatsApp dispatches and send automated payment reminder links.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-right">
            <div className="text-[11px] text-teal-200 uppercase font-semibold">Total Credit Outstanding</div>
            <div className="text-2xl font-black text-white font-mono">{FORMAT_RUPEE(totalKhataBilled)}</div>
          </div>

          <button onClick={() => setAddCustomerModalOpen(true)} className="bg-white hover:bg-slate-100 text-teal-950 font-bold px-5 py-4 rounded-2xl shadow-md text-xs flex items-center gap-2 transition-all cursor-pointer">
            <UserPlus className="w-4 h-4 text-teal-700"/>
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Customer Khata Ledger Table */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Khata Accounts ({khataAccounts.length})</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Manage credit limits, time limits, due dates, and settlement actions</p>
          </div>
        </div>

        {khataAccounts.length === 0 ? (<div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
            <p className="font-bold text-slate-700 dark:text-slate-300">No customer Khata accounts registered yet</p>
            <p>Click "Add Customer" to create an interest-free 15, 30, or 45 day credit account for your regular customers.</p>
          </div>) : (<div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-[#2E3340] pb-3">
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Credit Limit</th>
                  <th className="pb-3">Outstanding Due</th>
                  <th className="pb-3">Time Limit & Due Date</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Last Active</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
                {khataAccounts.map((account) => {
                const dueStatus = calculateDueStatus(account.dueDate);
                return (<tr key={account.id} className="hover:bg-slate-50 dark:hover:bg-[#282C37]/50 transition-colors">
                      <td className="py-4">
                        <div className="font-bold text-sm text-slate-900 dark:text-white">{account.customerName}</div>
                        <div className="text-slate-400 text-[11px]">+91 {account.customerPhone}</div>
                      </td>
                      <td className="py-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                        {FORMAT_RUPEE(account.creditLimit)}
                      </td>
                      <td className="py-4 font-mono font-black text-teal-600 dark:text-teal-400 text-sm">
                        {FORMAT_RUPEE(account.outstandingBalance)}
                      </td>
                      <td className="py-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-700 dark:text-slate-300">{account.billingCycleDays || 30} Days</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${dueStatus.isOverdue
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40'
                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'}`}>
                            {dueStatus.label}
                          </span>
                        </div>
                      </td>
                      <td className="py-4">
                        <StatusBadge status={account.status} size="sm"/>
                      </td>
                      <td className="py-4 text-slate-500 dark:text-slate-400">{account.lastTransactionDate}</td>
                      <td className="py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button type="button" onClick={() => setStatementAccount(account)} className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#2E3340] hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 font-bold text-[11px] cursor-pointer">
                            Statement
                          </button>

                          {account.outstandingBalance > 0 && (<>
                              <button type="button" onClick={() => handleSendReminder(account.customerName, account.customerPhone, account.outstandingBalance, account.dueDate)} className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 font-bold text-[11px] flex items-center gap-1 cursor-pointer" title="Send WhatsApp Reminder">
                                <MessageCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400"/> Reminder
                              </button>

                              <button type="button" onClick={() => handleOpenPayment(account.id, account.outstandingBalance)} className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] shadow-sm cursor-pointer">
                                Record Pay
                              </button>
                            </>)}
                        </div>
                      </td>
                    </tr>);
            })}
              </tbody>
            </table>
          </div>)}
      </div>

      {/* Modal 1: Add Customer to Khata */}
      <Modal isOpen={addCustomerModalOpen} onClose={() => setAddCustomerModalOpen(false)} title="Add Customer to Digital Khata">
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Customer Name *</label>
            <input type="text" required value={newCustName} onChange={(e) => setNewCustName(e.target.value)} placeholder="e.g. Priya Sharma" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Mobile Phone (10 digits) *</label>
            <input type="tel" required maxLength={10} value={newCustPhone} onChange={(e) => setNewCustPhone(e.target.value)} placeholder="e.g. 9845012847" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Credit Limit (₹) *</label>
              <input type="number" required min={500} max={50000} value={newCustLimit} onChange={(e) => setNewCustLimit(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm font-bold font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Billing Time Limit *</label>
              <select value={newCustCycle} onChange={(e) => setNewCustCycle(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
                <option value={15} className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">15 Days Time Limit</option>
                <option value={30} className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">30 Days (Monthly)</option>
                <option value={45} className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">45 Days Extended</option>
              </select>
            </div>
          </div>

          <button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl shadow-sm text-xs cursor-pointer">
            Create Khata Account
          </button>
        </form>
      </Modal>

      {/* Modal 2: Record Customer Payment */}
      <Modal isOpen={recordPayModalOpen} onClose={() => setRecordPayModalOpen(false)} title="Record Khata Payment Received">
        <form onSubmit={handleConfirmPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Payment Amount (₹) *</label>
            <input type="number" required min={1} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-base font-bold font-mono text-teal-600 dark:text-teal-400 focus:outline-none focus:border-cyan-500"/>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Payment Mode</label>
            <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">UPI (Store QR Scan)</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Direct Cash at Counter</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Bank IMPS Transfer</option>
            </select>
          </div>

          <button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl shadow-sm text-xs cursor-pointer">
            Confirm & Deduct Balance
          </button>
        </form>
      </Modal>

      {/* Modal 3: Statement Drawer */}
      <Modal isOpen={Boolean(statementAccount)} onClose={() => setStatementAccount(null)} title="Customer Ledger Statement" subtitle={statementAccount?.customerName} maxWidth="lg">
        {statementAccount && (<div className="space-y-4">
            <div className="p-4 bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/40 rounded-2xl flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Current Outstanding:</span>
                <span className="font-black text-teal-700 dark:text-teal-300 ml-1 font-mono text-sm">
                  {FORMAT_RUPEE(statementAccount.outstandingBalance)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Credit Cycle:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 ml-1">
                  {statementAccount.billingCycleDays || 30} Days (Due: {statementAccount.dueDate})
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#2E3340] max-h-72 overflow-y-auto">
              {statementAccount.transactions.map((tx) => (<div key={tx.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs ${tx.type === 'DEBIT' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'}`}>
                      {tx.type === 'DEBIT' ? <ArrowUpRight className="w-3.5 h-3.5"/> : <ArrowDownLeft className="w-3.5 h-3.5"/>}
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200">{tx.description}</div>
                      <div className="text-[10px] text-slate-400">{tx.date}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`font-mono font-bold ${tx.type === 'DEBIT' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {tx.type === 'DEBIT' ? `+ ${FORMAT_RUPEE(tx.amount)}` : `- ${FORMAT_RUPEE(tx.amount)}`}
                    </div>
                    <div className="text-[10px] text-slate-400">Bal: {FORMAT_RUPEE(tx.balanceAfter)}</div>
                  </div>
                </div>))}
            </div>
          </div>)}
      </Modal>
    </div>);
};
