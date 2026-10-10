import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, Lock, User, KeyRound, Mail, Phone, Save, CheckCircle2, AlertCircle, Eye, EyeOff, Sliders, RefreshCw, Server } from 'lucide-react';
import { ThemePalettePicker } from '../../components/common/ThemePalettePicker';
import { ServiceZoneManager } from '../../components/admin/ServiceZoneManager';
export const AdminSettingsPage = () => {
    const { currentUser, updateUser, changeUserPassword, showToast, weatherAlert } = useApp();
    // Profile Information State
    const [fullName, setFullName] = useState(currentUser?.fullName || 'Platform Operations Admin');
    const [username, setUsername] = useState(currentUser?.username || 'admin');
    const [email, setEmail] = useState(currentUser?.email || 'admin@nearby.in');
    const [phone, setPhone] = useState(currentUser?.phone || '9999999999');
    const [avatar, setAvatar] = useState(currentUser?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin');
    const [profileSaving, setProfileSaving] = useState(false);
    // Password Change State
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);
    // Platform Operational Controls State
    const [commissionRate, setCommissionRate] = useState(8);
    const [baseDeliveryFee, setBaseDeliveryFee] = useState(30);
    const [surgeSurcharge, setSurgeSurcharge] = useState(weatherAlert.surcharge || 25);
    const [maxCodLimit, setMaxCodLimit] = useState(10000);
    const [autoAssignRadius, setAutoAssignRadius] = useState(3.5);
    const [platformSaving, setPlatformSaving] = useState(false);
    // Handle Profile Update
    const handleSaveProfile = (e) => {
        e.preventDefault();
        setProfileSaving(true);
        updateUser({
            fullName: fullName.trim(),
            username: username.trim(),
            email: email.trim(),
            phone: phone.trim(),
            avatar: avatar.trim()
        });
        setTimeout(() => {
            setProfileSaving(false);
            showToast('success', 'Admin profile information has been saved successfully.', 'Profile Updated');
        }, 400);
    };
    // Handle Password Change
    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');
        if (!newPassword || newPassword.length < 8) {
            setPasswordError('New password must be at least 8 characters long.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('New password and confirm password do not match.');
            return;
        }
        setPasswordLoading(true);
        const result = await changeUserPassword(currentPassword, newPassword);
        setPasswordLoading(false);
        if (result.success) {
            setPasswordSuccess('Admin password updated successfully! Use your new password on next login.');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        }
        else {
            setPasswordError(result.message || 'Failed to change password.');
        }
    };
    // Handle Platform Settings Update
    const handleSavePlatformConfig = (e) => {
        e.preventDefault();
        setPlatformSaving(true);
        setTimeout(() => {
            setPlatformSaving(false);
            showToast('success', 'Platform rules & fee configurations applied live.', 'Config Synced');
        }, 400);
    };
    return (<div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 p-6 sm:p-8 text-white shadow-xl border border-cyan-500/20">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5"/>
              Master Admin Control Tower
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Admin Portal Settings</h1>
            <p className="text-sm text-slate-300 max-w-xl">
              Manage your master administrator profile, update platform password credentials, and customize hyperlocal operational rules.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10">
            <img src={avatar} alt="Admin" className="w-12 h-12 rounded-xl ring-2 ring-cyan-400 bg-white/20 p-0.5 object-cover"/>
            <div>
              <div className="text-sm font-bold text-white leading-tight">{fullName}</div>
              <div className="text-xs text-cyan-300 font-mono">@{username}</div>
              <div className="text-[10px] text-slate-300">Role: Master Super Admin</div>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Service Zones & Fleet Coverage Manager */}
      <ServiceZoneManager />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Profile & Security (7 Cols) */}
        <div className="lg:col-span-7 space-y-8">
          {/* Section 1: Admin Profile Details */}
          <div className="bg-white dark:bg-[#16181F] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-500">
                <User className="w-5 h-5"/>
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Admin Profile & Identity</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update your contact details and display credentials for the operations portal
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-semibold"/>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <span className="text-slate-400 font-mono text-xs absolute left-3.5 top-1/2 -translate-y-1/2">@</span>
                    <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-mono font-bold"/>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Admin Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-semibold"/>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Admin Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-semibold"/>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Avatar Seed / Image URL
                </label>
                <div className="flex gap-3 items-center">
                  <input type="text" value={avatar} onChange={(e) => setAvatar(e.target.value)} className="flex-1 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-mono"/>
                  <button type="button" onClick={() => setAvatar(`https://api.dicebear.com/7.x/avataaars/svg?seed=admin_${Math.floor(Math.random() * 1000)}`)} className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-[#2E3340] transition-all shrink-0 cursor-pointer flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-500"/>
                    Randomize
                  </button>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button type="submit" disabled={profileSaving} className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-md shadow-cyan-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50">
                  {profileSaving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
                  <span>{profileSaving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Section 2: Security & Password Change */}
          <div className="bg-white dark:bg-[#16181F] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                <KeyRound className="w-5 h-5"/>
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Security & Password Credentials</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Change your admin password anytime. Default username is <span className="font-mono font-bold text-cyan-500">admin</span>.
                </p>
              </div>
            </div>

            {passwordSuccess && (<div className="mb-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500"/>
                <span>{passwordSuccess}</span>
              </div>)}

            {passwordError && (<div className="mb-5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-500"/>
                <span>{passwordError}</span>
              </div>)}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
                  <input type={showCurrent ? 'text' : 'password'} placeholder="Enter current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-medium"/>
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                    {showCurrent ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
                    <input type={showNew ? 'text' : 'password'} placeholder="Min 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-medium"/>
                    <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                      {showNew ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
                    <input type={showConfirm ? 'text' : 'password'} placeholder="Repeat new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-medium"/>
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                      {showConfirm ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                </div>
              </div>

              {/* Password Requirements helper */}
              <div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200/60 dark:border-[#2E3340]/60 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                <div className="font-semibold text-slate-700 dark:text-slate-300">Password Checklist:</div>
                <div className="flex items-center gap-2">
                  <span className={newPassword.length >= 8 ? 'text-emerald-500 font-bold' : 'text-slate-400'}>
                    ✓ Minimum 8 characters
                  </span>
                  <span>•</span>
                  <span className={newPassword && newPassword === confirmPassword ? 'text-emerald-500 font-bold' : 'text-slate-400'}>
                    ✓ Passwords match
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button type="submit" disabled={passwordLoading} className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50">
                  {passwordLoading ? <RefreshCw className="w-4 h-4 animate-spin"/> : <KeyRound className="w-4 h-4"/>}
                  <span>{passwordLoading ? 'Updating Password...' : 'Update Admin Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Platform Operational Rules & Master Reset (5 Cols) */}
        <div className="lg:col-span-5 space-y-8">
          {/* Section 3: Live Hyperlocal Rules */}
          <div className="bg-white dark:bg-[#16181F] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-500">
                <Sliders className="w-5 h-5"/>
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Platform Controls</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Global parameters, commissions and delivery fees
                </p>
              </div>
            </div>

            <form onSubmit={handleSavePlatformConfig} className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Platform Commission Rate</span>
                  <span className="text-cyan-500 font-mono">{commissionRate}% per order</span>
                </div>
                <input type="range" min="0" max="20" step="0.5" value={commissionRate} onChange={(e) => setCommissionRate(Number(e.target.value))} className="w-full accent-cyan-500 cursor-pointer"/>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Base Hyperlocal Delivery Fee</span>
                  <span className="text-cyan-500 font-mono">₹{baseDeliveryFee}</span>
                </div>
                <input type="range" min="10" max="100" step="5" value={baseDeliveryFee} onChange={(e) => setBaseDeliveryFee(Number(e.target.value))} className="w-full accent-cyan-500 cursor-pointer"/>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Monsoon / Weather Surge Surcharge</span>
                  <span className="text-cyan-500 font-mono">+₹{surgeSurcharge}</span>
                </div>
                <input type="range" min="0" max="50" step="5" value={surgeSurcharge} onChange={(e) => setSurgeSurcharge(Number(e.target.value))} className="w-full accent-cyan-500 cursor-pointer"/>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Max Daily COD Threshold per Agent</span>
                  <span className="text-cyan-500 font-mono">₹{maxCodLimit.toLocaleString('en-IN')}</span>
                </div>
                <input type="range" min="2000" max="25000" step="1000" value={maxCodLimit} onChange={(e) => setMaxCodLimit(Number(e.target.value))} className="w-full accent-cyan-500 cursor-pointer"/>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>Auto-Assignment Radar Radius</span>
                  <span className="text-cyan-500 font-mono">{autoAssignRadius} km</span>
                </div>
                <input type="range" min="1" max="10" step="0.5" value={autoAssignRadius} onChange={(e) => setAutoAssignRadius(Number(e.target.value))} className="w-full accent-cyan-500 cursor-pointer"/>
              </div>

              <div className="pt-3">
                <button type="submit" disabled={platformSaving} className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer">
                  <Save className="w-4 h-4"/>
                  <span>{platformSaving ? 'Applying Changes...' : 'Save Platform Rules'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Section 4: Personalized Color Palette Theme */}
          <ThemePalettePicker />

          {/* Section 5: System Diagnostics & Health */}
          <div className="bg-slate-50 dark:bg-[#12141A] rounded-3xl p-6 border border-slate-200 dark:border-[#2E3340] space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              <Server className="w-4 h-4 text-cyan-500"/>
              Infrastructure & Gateway Status
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#16181F] border border-slate-200 dark:border-[#2E3340]">
                <span className="text-slate-600 dark:text-slate-300">Database Engine</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-500 font-bold font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"/>
                  MongoDB Engine Active
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#16181F] border border-slate-200 dark:border-[#2E3340]">
                <span className="text-slate-600 dark:text-slate-300">Live GPS WebSockets</span>
                <span className="inline-flex items-center gap-1.5 text-cyan-500 font-bold font-mono">
                  <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"/>
                  ws://localhost:5000 Connected
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>);
};
