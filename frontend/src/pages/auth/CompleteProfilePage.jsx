import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { User, Lock, Mail, ShieldCheck, ArrowRight, Package, Bike, Store, Sparkles, CheckCircle2, AlertCircle, Eye, EyeOff, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
export const CompleteProfilePage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { registerUser, showToast } = useApp();
    // Retrieve pending auth state from location state or localStorage
    const pendingGoogleProfile = (() => {
        if (location.state?.googleProfile)
            return location.state.googleProfile;
        const saved = localStorage.getItem('nearby_pending_google_profile');
        return saved ? JSON.parse(saved) : null;
    })();
    const pendingPhone = (() => {
        if (location.state?.verifiedPhone)
            return location.state.verifiedPhone;
        return localStorage.getItem('nearby_pending_phone') || '';
    })();
    const [fullName, setFullName] = useState(pendingGoogleProfile?.name || '');
    const [username, setUsername] = useState(pendingGoogleProfile?.email
        ? pendingGoogleProfile.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '')
        : pendingPhone
            ? `user_${pendingPhone.slice(-4)}`
            : '');
    const [email, setEmail] = useState(pendingGoogleProfile?.email || '');
    const [phone, setPhone] = useState(pendingPhone || pendingGoogleProfile?.phone || '');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState('customer');
    const [avatarSeed, setAvatarSeed] = useState(pendingGoogleProfile?.email || username || 'rider1');
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    // Pre-fill initial role if specified in params
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const roleParam = params.get('role');
        if (roleParam && ['customer', 'agent', 'shop', 'admin'].includes(roleParam)) {
            setRole(roleParam);
        }
    }, [location.search]);
    const roleOptions = [
        {
            id: 'customer',
            title: 'Customer',
            desc: 'Send parcels, order pickups, digital khata',
            icon: <Package className="w-5 h-5 text-cyan-500"/>
        },
        {
            id: 'agent',
            title: 'Delivery Rider',
            desc: 'Accept deliveries, live GPS route, daily COD cash',
            icon: <Bike className="w-5 h-5 text-emerald-500"/>
        },
        {
            id: 'shop',
            title: 'Shop Merchant',
            desc: 'Bulk dispatch, digital khata ledger, store analytics',
            icon: <Store className="w-5 h-5 text-indigo-500"/>
        }
    ];
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        if (!fullName.trim()) {
            setErrorMessage('Please enter your full name.');
            return;
        }
        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length < 10) {
            setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
            return;
        }
        if (password && password.length < 6) {
            setErrorMessage('Password must be at least 6 characters long.');
            return;
        }
        if (password && password !== confirmPassword) {
            setErrorMessage('Passwords do not match. Please re-check.');
            return;
        }
        setLoading(true);
        const cleanUsername = username.trim().toLowerCase().replace(/[^a-zA-Z0-9_]/g, '') || `user_${cleanPhone.slice(-4)}`;
        const avatarUrl = pendingGoogleProfile?.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`;
        // Register user across Backend API and Local state
        try {
            await registerUser({
                username: cleanUsername,
                email: email.trim().toLowerCase(),
                password: password || 'Nearby@2026',
                fullName: fullName.trim(),
                phone: cleanPhone,
                avatar: avatarUrl
            }, role);
            // Clear pending caches
            localStorage.removeItem('nearby_pending_google_profile');
            localStorage.removeItem('nearby_pending_phone');
            localStorage.removeItem('nearby_pending_google_role');
            try {
                confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
            }
            catch { }
            setLoading(false);
            showToast('success', `Welcome to Nearby Logistics, ${fullName}! Your profile has been created successfully.`, 'Account Setup Complete 🎉');
            navigate(`/${role}`);
        }
        catch (err) {
            setLoading(false);
            setErrorMessage(err?.message || 'Registration failed. Please try again.');
        }
    };
    return (<div className="min-h-screen bg-slate-50 dark:bg-[#12141A] text-slate-900 dark:text-white flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-xl w-full mx-auto">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-cyan-400 flex items-center justify-center mx-auto mb-3 shadow-cyan-glow">
            <Sparkles className="w-6 h-6 text-white"/>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Complete Your Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Setup your personal credentials, contact mobile number, and role preferences.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] rounded-3xl p-6 sm:p-8 shadow-xl">
          {/* Authenticated Source Banner */}
          {pendingGoogleProfile && (<div className="mb-5 p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={pendingGoogleProfile.picture} alt={pendingGoogleProfile.name} className="w-9 h-9 rounded-xl border border-cyan-500/30 object-cover"/>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <span>{pendingGoogleProfile.email}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500"/>
                  </div>
                  <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-medium">
                    Official Google OAuth 2.0 Identity Verified
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold bg-cyan-500 text-white px-2 py-0.5 rounded-full">
                Linked ✓
              </span>
            </div>)}

          {pendingPhone && !pendingGoogleProfile && (<div className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                  +91
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <span>+91 {pendingPhone}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500"/>
                  </div>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Phone Handset OTP Verified
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold bg-emerald-500 text-white px-2 py-0.5 rounded-full">
                Verified ✓
              </span>
            </div>)}

          {errorMessage && (<div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0"/>
              <span>{errorMessage}</span>
            </div>)}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Full Name & Username */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Your Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3"/>
                  <input type="text" required value={fullName} onChange={(e) => {
            setFullName(e.target.value);
            if (!username) {
                setUsername(e.target.value.toLowerCase().replace(/[^a-zA-Z0-9_]/g, ''));
            }
        }} placeholder="e.g. Subasree Sundaram" className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"/>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Username <span className="text-rose-500">*</span>
                </label>
                <input type="text" required value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-zA-Z0-9_]/g, ''))} placeholder="e.g. subasree" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"/>
              </div>
            </div>

            {/* 2. Phone Number (Indian Telecom Handset) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Your Mobile Number (For Handover OTP & Live Tracking Calls) <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <span>🇮🇳</span> +91
                </span>
                <input type="tel" required maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="98765 43210" className="w-full pl-16 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500 font-bold"/>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                This number is used to receive 6-digit delivery handover OTPs and rider calls.
              </p>
            </div>

            {/* 3. Email (if not coming from Google) */}
            {!pendingGoogleProfile && (<div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address <span className="text-slate-400">(Optional)</span>
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3"/>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. yourname@gmail.com" className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"/>
                </div>
              </div>)}

            {/* 4. Set Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Set Account Password <span className="text-slate-400 font-normal">(Min 6 chars)</span>
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3"/>
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create password" className="w-full pl-9 pr-9 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"/>
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                    {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3"/>
                  <input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm password" className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"/>
                </div>
              </div>
            </div>

            {/* 5. Role Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Choose Your Primary Role in Nearby Platform <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {roleOptions.map((opt) => {
            const isSelected = role === opt.id;
            return (<button key={opt.id} type="button" onClick={() => setRole(opt.id)} className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${isSelected
                    ? 'border-cyan-500 bg-cyan-500/10 ring-2 ring-cyan-500/30'
                    : 'border-slate-200 dark:border-[#2E3340] bg-slate-50 dark:bg-[#12141A] hover:border-slate-300 dark:hover:border-slate-600'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="p-1.5 rounded-xl bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] shadow-xs">
                          {opt.icon}
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-cyan-500"/>}
                      </div>
                      <div>
                        <span className="block text-xs font-bold text-slate-900 dark:text-white">
                          {opt.title}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {opt.desc}
                        </span>
                      </div>
                    </button>);
        })}
              </div>
            </div>

            {/* Submit Button */}
            <button type="submit" disabled={loading} className="w-full mt-2 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white font-black py-3 px-4 rounded-2xl shadow-cyan-glow flex items-center justify-center gap-2 text-sm transition-all cursor-pointer">
              <span>Complete Setup & Enter Platform</span>
              <ArrowRight className="w-4 h-4"/>
            </button>
          </form>
        </div>

        {/* Security Trust Note */}
        <div className="mt-4 text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-500"/>
          <span>Encrypted Credentials • 100% Tamper-Proof 6-Digit OTP Handover</span>
        </div>
      </div>
    </div>);
};
