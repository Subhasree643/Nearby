import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { Clock, ShieldAlert, CheckCircle2, FileCheck, RefreshCw, LogOut, Bike, Store, Sun, Moon, Package } from 'lucide-react';
export const ApprovalPendingScreen = () => {
    const { currentUser, updateUser, logout, showToast, registeredUsers, switchRole } = useApp();
    const { isDark, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const [checking, setChecking] = useState(false);
    const role = currentUser?.role || 'agent';
    const isAgent = role === 'agent';
    const handleCheckStatus = async () => {
        setChecking(true);
        try {
            // 1. Check local directory
            if (currentUser?.id && registeredUsers[currentUser.id]) {
                const localRec = registeredUsers[currentUser.id];
                if (localRec.isVerified) {
                    updateUser({ isVerified: true });
                    showToast('success', 'Your account has been approved by Admin! Welcome to your dashboard.', 'Approved ✓');
                    setChecking(false);
                    navigate(isAgent ? '/agent' : '/shop');
                    return;
                }
            }
            // 2. Check backend API
            const res = await api.getMe();
            if (res && res.success && res.user) {
                if (res.user.isVerified) {
                    updateUser({ ...res.user, isVerified: true });
                    showToast('success', 'Your account has been approved by Admin! Welcome to your dashboard.', 'Approved ✓');
                    setChecking(false);
                    navigate(isAgent ? '/agent' : '/shop');
                    return;
                }
            }
            showToast('info', 'Your application is still under review by our operations admin. Please check back shortly.', 'Pending Approval');
        }
        catch {
            showToast('info', 'Application status: Verification in progress by platform operations.', 'Pending Review');
        }
        finally {
            setChecking(false);
        }
    };
    const handleLogout = () => {
        logout();
        navigate('/auth/login?role=' + role);
    };
    return (<div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-2xl w-full mx-auto mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center font-bold">
            {isAgent ? <Bike className="w-4 h-4"/> : <Store className="w-4 h-4"/>}
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isAgent ? 'Delivery Partner Portal' : 'Merchant Store Portal'}
          </span>
        </div>

        <button onClick={toggleTheme} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1F222B] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-400 transition-colors cursor-pointer">
          {isDark ? <Sun className="w-4 h-4 text-cyan-400"/> : <Moon className="w-4 h-4 text-slate-600"/>}
        </button>
      </div>

      <div className="max-w-2xl w-full mx-auto bg-white dark:bg-[#1F222B] rounded-3xl p-8 sm:p-10 border border-slate-200 dark:border-[#2E3340] shadow-xl space-y-8 transition-colors">
        {/* Verification Alert Badge */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6 animate-pulse"/>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Waiting for Admin Approval
              </h2>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Under Verification
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Your registration has been received successfully. The platform administrator must verify your documents and profile before dashboard access is activated.
            </p>
          </div>
        </div>

        {/* Verification Progress Stepper */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Verification Pipeline
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <span>Step 1: Registration</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500"/>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Profile details, mobile phone, and documents submitted.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                <span>Step 2: Admin Audit</span>
                <Clock className="w-4 h-4 text-amber-500 animate-spin"/>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                Admin is verifying commercial license & KYC legitimacy.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-1.5 opacity-60">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>Step 3: Portal Active</span>
                <FileCheck className="w-4 h-4"/>
              </div>
              <p className="text-[11px] text-slate-400">
                Full access to order dispatch radar & financials.
              </p>
            </div>
          </div>
        </div>

        {/* Applicant Profile Snapshot */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-3">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Applicant Application Details
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Full Name</span>
              <strong className="text-slate-900 dark:text-white font-medium">{currentUser?.fullName || 'Partner'}</strong>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Registered Mobile</span>
              <strong className="text-slate-900 dark:text-white font-mono">{currentUser?.phone ? `+91 ${currentUser.phone}` : '—'}</strong>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">{isAgent ? 'Vehicle Number' : 'Shop Name'}</span>
              <strong className="text-slate-900 dark:text-white">{isAgent ? (currentUser?.vehicleNo || 'Two Wheeler') : (currentUser?.shopName || 'Retail Merchant')}</strong>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Application ID</span>
              <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{currentUser?.id || 'USR-PENDING'}</strong>
            </div>
          </div>
        </div>

        {/* Switch to Customer Mode while awaiting review */}
        <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Package className="w-4 h-4 text-cyan-500 shrink-0"/>
            <div>
              <p className="font-bold text-slate-900 dark:text-white">Need to use Customer services?</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">You can send parcels and track deliveries while your partner verification is in progress.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await switchRole('customer');
              navigate('/customer');
            }}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
          >
            Switch to Customer Mode 📦
          </button>
        </div>

        {currentUser?.role === 'admin' && (
          <div className="p-3.5 rounded-xl bg-cyan-500/5 border border-cyan-500/20 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-cyan-500 shrink-0"/>
              <span>Admin Operator Desk: Applications can be audited & approved at <strong className="text-cyan-600 dark:text-cyan-400 font-mono">/admin/approvals</strong>.</span>
            </div>
            <Link to="/admin/approvals" className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline shrink-0">
              Go to Admin Desk →
            </Link>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <button type="button" onClick={handleCheckStatus} disabled={checking} className="w-full sm:flex-1 py-3 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-cyan-glow flex items-center justify-center gap-2 transition-all cursor-pointer">
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`}/>
            <span>{checking ? 'Checking Status with Admin Engine...' : 'Check Verification Status'}</span>
          </button>

          <button type="button" onClick={handleLogout} className="w-full sm:w-auto py-3 px-5 rounded-xl bg-slate-100 dark:bg-[#12141A] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer">
            <LogOut className="w-4 h-4"/>
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>);
};
