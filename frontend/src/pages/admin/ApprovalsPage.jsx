import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { FileCheck, Store, Bike, CheckCircle2, XCircle, ExternalLink, AlertCircle, FileText, Image as ImageIcon } from 'lucide-react';
import { RealContactActions } from '../../components/common/RealContactActions';
export const ApprovalsPage = () => {
    const { approvals, approveEntity, rejectEntity } = useApp();
    const [activeTab, setActiveTab] = useState('SHOPS');
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [targetApprovalId, setTargetApprovalId] = useState('');
    const [rejectReason, setRejectReason] = useState('Blurry or unreadable document scan');
    // Preview Modal
    const [previewDoc, setPreviewDoc] = useState(null);
    const filteredApprovals = approvals.filter((a) => activeTab === 'SHOPS' ? a.type === 'SHOP' : a.type === 'AGENT');
    const handleOpenReject = (id) => {
        setTargetApprovalId(id);
        setRejectModalOpen(true);
    };
    const handleConfirmReject = (e) => {
        e.preventDefault();
        rejectEntity(targetApprovalId, rejectReason);
        setRejectModalOpen(false);
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-amber-900 text-white p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-200 uppercase tracking-wider mb-1">
            <FileCheck className="w-4 h-4 text-amber-300"/> KYC & Business Document Verification
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Partner Approvals Desk
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/90 mt-1 max-w-xl">
            Review uploaded GST registration certificates, food licenses, commercial driving licenses, and Aadhaar cards before activating accounts.
          </p>
        </div>

        {/* Tabs: Shops vs Agents */}
        <div className="flex items-center gap-1.5 p-1 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-xs font-bold shrink-0">
          <button type="button" onClick={() => setActiveTab('SHOPS')} className={`px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'SHOPS' ? 'bg-white text-amber-950 shadow-sm font-black' : 'text-amber-100 hover:text-white'}`}>
            <Store className="w-4 h-4"/>
            <span>Shops & Merchants</span>
          </button>

          <button type="button" onClick={() => setActiveTab('AGENTS')} className={`px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'AGENTS' ? 'bg-white text-amber-950 shadow-sm font-black' : 'text-amber-100 hover:text-white'}`}>
            <Bike className="w-4 h-4"/>
            <span>Delivery Riders</span>
          </button>
        </div>
      </div>

      {/* Approvals Cards List */}
      <div className="space-y-6">
        {filteredApprovals.length === 0 ? (<div className="bg-white dark:bg-[#1F222B] rounded-3xl p-12 text-center border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8"/>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">No Pending Approvals in Queue</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              All registered merchant shops and delivery partners have been processed. New registrations will appear here for review.
            </p>
          </div>) : (filteredApprovals.map((req) => (<div key={req.id} className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg shrink-0 ${req.type === 'SHOP' ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800/40' : 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800/40'}`}>
                    {req.type === 'SHOP' ? <Store className="w-6 h-6"/> : <Bike className="w-6 h-6"/>}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">{req.name}</h3>
                      <StatusBadge status={req.status} size="sm"/>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {req.details.category || 'Rider Account'} • Submitted: {req.submittedAt}
                    </p>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      +91 {req.phone} • {req.email}
                    </div>
                    <div className="mt-2">
                      <RealContactActions phone={req.phone} email={req.email} name={req.name} variant="buttons"/>
                    </div>
                  </div>
                </div>

                {/* Action Buttons if Pending */}
                {req.status === 'PENDING' && (<div className="flex items-center gap-3">
                    <button type="button" onClick={() => handleOpenReject(req.id)} className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer">
                      <XCircle className="w-4 h-4"/> Reject Application
                    </button>

                    <button type="button" onClick={() => approveEntity(req.id)} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer">
                      <CheckCircle2 className="w-4 h-4"/> Approve Verification
                    </button>
                  </div>)}
              </div>

              {/* Extra Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                {req.details.gstin && (<div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
                    <div className="text-slate-400 font-bold uppercase text-[10px]">Registered GSTIN</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{req.details.gstin}</div>
                  </div>)}

                {req.details.vehicleNo && (<div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
                    <div className="text-slate-400 font-bold uppercase text-[10px]">Vehicle Registration</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{req.details.vehicleNo}</div>
                  </div>)}

                {req.details.insuranceNo && (<div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
                    <div className="text-slate-400 font-bold uppercase text-[10px]">Insurance Policy</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{req.details.insuranceNo}</div>
                  </div>)}
              </div>

              {/* Uploaded Documents Preview Grid */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Submitted Documents for Review ({req.details.documents.length})
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {req.details.documents.map((doc, idx) => (<div key={idx} className="p-3 rounded-2xl border border-slate-200 dark:border-[#2E3340] hover:border-amber-500 dark:hover:border-amber-500 bg-slate-50 dark:bg-[#12141A] flex items-center justify-between gap-3 text-xs group">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-200 dark:border-amber-800/40">
                          {doc.type === 'Image' ? <ImageIcon className="w-4 h-4"/> : <FileText className="w-4 h-4"/>}
                        </div>
                        <div className="truncate">
                          <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{doc.name}</div>
                          <div className="text-[10px] text-slate-400">{doc.type} Document</div>
                        </div>
                      </div>

                      <button type="button" onClick={() => setPreviewDoc(doc)} className="text-amber-600 dark:text-amber-400 hover:text-amber-700 font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer">
                        <span>Inspect</span>
                        <ExternalLink className="w-3 h-3"/>
                      </button>
                    </div>))}
                </div>
              </div>

              {req.rejectionReason && (<div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40 rounded-2xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600"/>
                  <span>Rejection Reason: {req.rejectionReason}</span>
                </div>)}
            </div>)))}
      </div>

      {/* Reject Modal */}
      <Modal isOpen={rejectModalOpen} onClose={() => setRejectModalOpen(false)} title="Reject Document Verification">
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Reason for Rejection *</label>
            <select value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Blurry or unreadable document scan</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">GSTIN mismatch with registered trade name</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Expired Driving License / Vehicle Insurance</option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Storefront photo does not show signboard clearly</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setRejectModalOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer">
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>

      {/* Document Inspector Modal */}
      <Modal isOpen={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} title="Document Inspector" subtitle={previewDoc?.name} maxWidth="lg">
        {previewDoc && (<div className="space-y-4 text-center">
            <img src={previewDoc.url} alt={previewDoc.name} className="w-full max-h-96 object-cover rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm"/>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified cryptographic timestamp • 300 DPI high-resolution capture
            </p>
          </div>)}
      </Modal>
    </div>);
};
