import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { MessageSquareWarning, CheckCircle2 } from 'lucide-react';
export const ComplaintsPage = () => {
    const { complaints, updateComplaintStatus, showToast } = useApp();
    const [activeTab, setActiveTab] = useState('OPEN');
    const [resolveModalOpen, setResolveModalOpen] = useState(false);
    const [selectedTicketId, setSelectedTicketId] = useState('');
    const [resolutionNote, setResolutionNote] = useState('');
    const [assignedSpecialist, setAssignedSpecialist] = useState('Priya Sundaram (Ops Lead)');
    const filteredComplaints = complaints.filter((c) => c.status === activeTab);
    const handleOpenResolve = (id) => {
        setSelectedTicketId(id);
        setResolutionNote('Customer contacted via phone. Wallet credit compensation issued and rider coached.');
        setResolveModalOpen(true);
    };
    const handleConfirmResolve = (e) => {
        e.preventDefault();
        updateComplaintStatus(selectedTicketId, 'RESOLVED', assignedSpecialist, resolutionNote);
        setResolveModalOpen(false);
    };
    const handleMarkInProgress = (id) => {
        updateComplaintStatus(id, 'IN_PROGRESS', assignedSpecialist);
        showToast('info', `Ticket #${id} is now In Progress assigned to ${assignedSpecialist}.`);
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-amber-900 text-white p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-200 uppercase tracking-wider mb-1">
            <MessageSquareWarning className="w-4 h-4 text-amber-300"/> Customer Escalations & Support Tickets
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Complaints & Dispute Resolution
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/90 mt-1 max-w-xl">
            Handle customer disputes on damaged packages, delayed deliveries, or rider conduct with direct wallet refunds.
          </p>
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-xs font-bold shrink-0">
          {['OPEN', 'IN_PROGRESS', 'RESOLVED'].map((tab) => (<button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 rounded-xl transition-all capitalize cursor-pointer ${activeTab === tab
                ? 'bg-white text-amber-950 shadow-sm font-black'
                : 'text-amber-100 hover:text-white'}`}>
              {tab.replace('_', ' ').toLowerCase()} ({complaints.filter((c) => c.status === tab).length})
            </button>))}
        </div>
      </div>

      {/* Complaints List */}
      <div className="space-y-4">
        {filteredComplaints.length === 0 ? (<div className="bg-white dark:bg-[#1F222B] p-12 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm text-center text-xs text-slate-500 dark:text-slate-400">
            No complaints in {activeTab.replace('_', ' ')} queue.
          </div>) : (filteredComplaints.map((ticket) => (<div key={ticket.id} className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#2E3340]">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-sm text-cyan-600 dark:text-cyan-400">#{ticket.id}</span>
                  <StatusBadge status={ticket.status} size="sm"/>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ticket.severity === 'HIGH' || ticket.severity === 'URGENT'
                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40'
                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'}`}>
                    Severity: {ticket.severity}
                  </span>
                </div>

                <div className="text-xs text-slate-400">Created: {ticket.createdAt}</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-slate-50 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Customer Details</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{ticket.customerName}</div>
                  <div className="text-slate-500 dark:text-slate-400">+91 {ticket.customerPhone}</div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Related Order & Rider</div>
                  <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">#{ticket.orderId}</div>
                  <div className="text-slate-500 dark:text-slate-400">Rider: {ticket.agentName || 'Assigned Agent'}</div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Issue Category</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{ticket.category.replace(/_/g, ' ')}</div>
                  <div className="text-slate-500 dark:text-slate-400">{ticket.assignedTo || 'Unassigned'}</div>
                </div>
              </div>

              {/* Description */}
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-200">
                <strong className="text-amber-950 dark:text-amber-100 font-bold block mb-1">Customer Statement:</strong>
                "{ticket.description}"
              </div>

              {ticket.resolutionNote && (<div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs text-emerald-900 dark:text-emerald-200">
                  <strong className="text-emerald-950 dark:text-emerald-100 font-bold block mb-1">Resolution Summary:</strong>
                  {ticket.resolutionNote}
                </div>)}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                {ticket.status === 'OPEN' && (<button type="button" onClick={() => handleMarkInProgress(ticket.id)} className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-cyan-glow cursor-pointer">
                    Assign & Mark In Progress
                  </button>)}

                {ticket.status !== 'RESOLVED' && (<button type="button" onClick={() => handleOpenResolve(ticket.id)} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer">
                    <CheckCircle2 className="w-4 h-4"/> Resolve Ticket
                  </button>)}
              </div>
            </div>)))}
      </div>

      {/* Resolve Modal */}
      <Modal isOpen={resolveModalOpen} onClose={() => setResolveModalOpen(false)} title="Resolve Customer Dispute" subtitle={`Ticket #${selectedTicketId}`}>
        <form onSubmit={handleConfirmResolve} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Resolution Note & Actions Taken *
            </label>
            <textarea rows={3} required value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Assigned Support Lead
            </label>
            <input type="text" value={assignedSpecialist} onChange={(e) => setAssignedSpecialist(e.target.value)} className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
          </div>

          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md text-xs cursor-pointer">
            Confirm Resolution & Close Ticket
          </button>
        </form>
      </Modal>
    </div>);
};
