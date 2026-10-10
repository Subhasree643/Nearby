import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import { FeedbackModal } from '../../components/common/FeedbackModal';
import { JWTInspectorModal } from '../../components/auth/JWTInspectorModal';
import { ThemePalettePicker } from '../../components/common/ThemePalettePicker';
import { User, MapPin, ShieldCheck, Plus, Trash2, Lock, Mail, Key, MessageSquare, Fingerprint, Code, Smartphone, Eye, EyeOff, Volume2, Check, Bell, BellRing, Loader2 } from 'lucide-react';
import { requestFCMToken } from '../../config/firebase';
import { api } from '../../services/api';

const AVATAR_PRESETS = [
    'subasree',
    'alex',
    'sarah',
    'karthik',
    'ananya',
    'priya',
    'vikram',
    'kavya'
];
export const CustomerProfilePage = () => {
    const { currentUser, jwtToken, jwtPayload, updateUser, clearAllTestData, showToast, showUndoToast } = useApp();
    const [activeTab, setActiveTab] = useState('DETAILS');
    const [feedbackOpen, setFeedbackOpen] = useState(false);
    const [jwtModalOpen, setJwtModalOpen] = useState(false);
    const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
    // Form State
    const [fullName, setFullName] = useState(currentUser?.fullName || '');
    const [username, setUsername] = useState(currentUser?.username || '');
    const [phone, setPhone] = useState(currentUser?.phone || '');
    const [email, setEmail] = useState(currentUser?.email || '');
    const [selectedAvatar, setSelectedAvatar] = useState(currentUser?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.username || 'user'}`);
    // Password Update State
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    // Notifications State
    const [channelPref, setChannelPref] = useState(currentUser?.notificationChannelPreference || 'BOTH');
    const [waNumber, setWaNumber] = useState(currentUser?.whatsappNumber || currentUser?.phone || '');
    const [notifPreferences, setNotifPreferences] = useState({
        smsOtp: true,
        whatsappAlerts: true,
        pushTracking: true,
        soundEffects: true,
        promoOffers: false
    });
    const [fcmLoading, setFcmLoading] = useState(false);
    const [pushPermission, setPushPermission] = useState(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            return Notification.permission;
        }
        return 'default';
    });

    const handleEnablePushNotifications = async () => {
        setFcmLoading(true);
        try {
            const token = await requestFCMToken();
            if (token) {
                await api.saveFcmToken(token);
                setPushPermission('granted');
                showToast('success', 'Web push notifications enabled! You will receive live order tracking alerts.', 'Push Active ✓');
            } else {
                if ('Notification' in window) {
                    setPushPermission(Notification.permission);
                    if (Notification.permission === 'denied') {
                        showToast('error', 'Push permission was denied. Please allow notifications in your browser address bar.');
                    } else {
                        showToast('info', 'Push notifications permission was dismissed.');
                    }
                }
            }
        } catch (err) {
            showToast('error', 'Failed to register push notifications: ' + err.message);
        } finally {
            setFcmLoading(false);
        }
    };

    // Saved Addresses State
    const [savedAddresses, setSavedAddresses] = useState(() => {
        const saved = localStorage.getItem('nearby_addresses');
        return saved ? JSON.parse(saved) : [];
    });
    const [addressModalOpen, setAddressModalOpen] = useState(false);
    const [newAddr, setNewAddr] = useState({
        tag: 'Home',
        street: '',
        area: '',
        city: '',
        pincode: '',
        contactName: currentUser?.fullName || '',
        contactPhone: currentUser?.phone || ''
    });
    const handleSaveProfile = (e) => {
        e.preventDefault();
        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone && cleanPhone.length < 10) {
            showToast('error', 'Please enter a valid 10-digit mobile number.');
            return;
        }
        updateUser({
            fullName: fullName.trim(),
            username: username.trim().toLowerCase(),
            phone: cleanPhone || phone,
            email: email.trim().toLowerCase(),
            avatar: selectedAvatar
        });
        showToast('success', 'Profile and personal details updated successfully!', 'Saved ✓');
    };
    const handleUpdatePassword = (e) => {
        e.preventDefault();
        if (newPassword.length < 6) {
            showToast('error', 'Password must be at least 6 characters long.');
            return;
        }
        if (newPassword !== confirmPassword) {
            showToast('error', 'Passwords do not match. Please re-enter.');
            return;
        }
        updateUser({ password: newPassword });
        setNewPassword('');
        setConfirmPassword('');
        showToast('success', 'Your password has been updated successfully!', 'Security Updated 🔒');
    };
    const handleAddAddress = (e) => {
        e.preventDefault();
        if (!newAddr.street || !newAddr.area) {
            showToast('error', 'Please enter street and area.');
            return;
        }
        const created = {
            id: `ADDR-${Date.now()}`,
            ...newAddr
        };
        const updated = [...savedAddresses, created];
        setSavedAddresses(updated);
        localStorage.setItem('nearby_addresses', JSON.stringify(updated));
        setAddressModalOpen(false);
        setNewAddr({
            tag: 'Home',
            street: '',
            area: '',
            city: '',
            pincode: '',
            contactName: currentUser?.fullName || '',
            contactPhone: currentUser?.phone || ''
        });
        showToast('success', `Saved new address "${created.tag} - ${created.area}"!`);
    };
    const handleDeleteAddressWithUndo = (addr) => {
        const updated = savedAddresses.filter((a) => a.id !== addr.id);
        setSavedAddresses(updated);
        localStorage.setItem('nearby_addresses', JSON.stringify(updated));
        showUndoToast(`Deleted address "${addr.tag} - ${addr.area}"`, () => {
            const restored = [...updated, addr];
            setSavedAddresses(restored);
            localStorage.setItem('nearby_addresses', JSON.stringify(restored));
            showToast('success', `Restored address "${addr.tag}"`);
        }, 'Address Removed');
    };
    return (<div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Profile Card with KYC badge */}
      <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 transition-colors">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="relative">
            <img src={selectedAvatar} alt="Avatar" className="w-16 h-16 rounded-2xl ring-2 ring-cyan-500 object-cover bg-slate-100 dark:bg-[#12141A] shadow-md"/>
            <span className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 text-white rounded-full text-[10px] font-bold shadow-xs">
              ✓
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                {currentUser?.fullName || 'Active Customer'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3"/>
                Verified 100%
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              +91 {currentUser?.phone || 'Not set'} • {currentUser?.email || 'Not set'} • @{currentUser?.username || 'user'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button onClick={() => setFeedbackOpen(true)} className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 dark:bg-[#12141A] hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl border border-slate-200 dark:border-[#2E3340] transition-colors cursor-pointer">
            <MessageSquare className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400"/>
            <span>Feedback</span>
          </button>

          <button onClick={() => setResetConfirmOpen(true)} className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl border border-rose-500/30 transition-colors cursor-pointer" title="Purge all test data and reset localStorage">
            <Trash2 className="w-3.5 h-3.5"/>
            <span>Reset Test Data</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#2E3340] pb-2 flex-wrap">
        <button onClick={() => setActiveTab('DETAILS')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'DETAILS'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
          Profile Details
        </button>
        <button onClick={() => setActiveTab('ADDRESSES')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'ADDRESSES'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
          Saved Places ({savedAddresses.length})
        </button>
        <button onClick={() => setActiveTab('NOTIFICATIONS')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'NOTIFICATIONS'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
          Notifications & Alerts
        </button>
        <button onClick={() => setActiveTab('SECURITY')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'SECURITY'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
          Security & Password
        </button>
      </div>

      {/* Tab: DETAILS */}
      {activeTab === 'DETAILS' && (<div className="space-y-6">
        <form onSubmit={handleSaveProfile} className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-5 transition-colors">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Personal Information</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Update your display name, linked phone number for OTPs, and profile avatar.
            </p>
          </div>

          {/* Avatar Chooser */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">
              Choose Profile Avatar
            </label>
            <div className="flex items-center gap-3 flex-wrap">
              {AVATAR_PRESETS.map((seed) => {
                const url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
                const isSelected = selectedAvatar === url;
                return (<button key={seed} type="button" onClick={() => setSelectedAvatar(url)} className={`w-12 h-12 rounded-2xl p-0.5 border-2 transition-all cursor-pointer overflow-hidden ${isSelected
                        ? 'border-cyan-500 scale-110 shadow-cyan-glow'
                        : 'border-slate-200 dark:border-[#2E3340] opacity-70 hover:opacity-100'}`}>
                    <img src={url} alt={seed} className="w-full h-full object-cover rounded-xl bg-slate-100 dark:bg-[#12141A]"/>
                  </button>);
            })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Your Full Name</label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute left-3"/>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Subasree Sundaram" className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"/>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Username (@handle)</label>
              <input type="text" required value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-zA-Z0-9_]/g, ''))} placeholder="e.g. subasree" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"/>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Mobile Phone Number (For Handover OTP)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-slate-500 dark:text-slate-400">🇮🇳 +91</span>
                <input type="tel" required maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="98765 43210" className="w-full pl-16 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white font-bold focus:outline-hidden focus:border-cyan-500"/>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Google / Email Address</label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3"/>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. yourname@gmail.com" className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"/>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow transition-all cursor-pointer flex items-center gap-2">
              <Check className="w-4 h-4"/>
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>

        <ThemePalettePicker />
        </div>)}

      {/* Tab: ADDRESSES */}
      {activeTab === 'ADDRESSES' && (<div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Saved Delivery Addresses</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Quick 1-tap destination selection for parcel dispatches
              </p>
            </div>
            <button onClick={() => setAddressModalOpen(true)} className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4"/>
              <span>Add New Place</span>
            </button>
          </div>

          {savedAddresses.length === 0 ? (<div className="p-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
              <MapPin className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50"/>
              <span>No saved addresses yet. Click "Add New Place" to save Home or Office locations.</span>
            </div>) : (<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedAddresses.map((addr) => (<div key={addr.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] flex items-start justify-between gap-3 group hover:border-cyan-500/50 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                        {addr.tag}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{addr.area}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {addr.street}, {addr.city} - {addr.pincode}
                    </p>
                  </div>

                  <button onClick={() => handleDeleteAddressWithUndo(addr)} className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer" title="Delete address (with Undo)">
                    <Trash2 className="w-4 h-4"/>
                  </button>
                </div>))}
            </div>)}
        </div>)}

      {/* Tab: NOTIFICATIONS */}
      {activeTab === 'NOTIFICATIONS' && (<div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-5 transition-colors">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Real-Time Notification Preferences</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Control how you receive delivery dispatches, OTP alerts, and live radar tracking milestones.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            {/* External Notification Channel Preference (WhatsApp / Email / Both / None) */}
            <div className="p-5 rounded-2xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/30 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500 text-white flex items-center justify-center font-bold shadow-cyan-glow">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">External Notification Channel</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Receive order milestones, rider assignments, and live radar tracking outside the app</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'BOTH', label: 'WhatsApp & Email', desc: 'Recommended', icon: '⚡' },
                  { id: 'WHATSAPP', label: 'WhatsApp Only', desc: 'Instant Chat Alert', icon: '💬' },
                  { id: 'EMAIL', label: 'Email Only', desc: 'HTML Invoices', icon: '✉️' },
                  { id: 'NONE', label: 'In-App Only', desc: 'Silent Mode', icon: '🔕' }
                ].map(ch => {
                  const isSelected = channelPref === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={async () => {
                        setChannelPref(ch.id);
                        try {
                          await api.updateProfile({ notificationChannelPreference: ch.id });
                          showToast('success', `Notification channel set to ${ch.label}!`);
                        } catch {
                          showToast('error', 'Failed to save channel preference.');
                        }
                      }}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-cyan-500 ring-2 ring-cyan-500/50 bg-cyan-500/10 dark:bg-cyan-500/20 font-bold shadow-xs'
                          : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-[#1A1D24]'
                      }`}
                    >
                      <div className="text-base mb-1">{ch.icon}</div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{ch.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{ch.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* WhatsApp Number Input if WhatsApp is enabled */}
              {(channelPref === 'WHATSAPP' || channelPref === 'BOTH') && (
                <div className="pt-2 border-t border-cyan-500/20 flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-full sm:flex-1">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      WhatsApp Phone Number (with Country Code)
                    </label>
                    <input
                      type="tel"
                      value={waNumber}
                      onChange={(e) => setWaNumber(e.target.value)}
                      placeholder="e.g. 919876543210"
                      className="w-full px-3 py-2 bg-white dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api.updateProfile({ whatsappNumber: waNumber.trim() });
                        showToast('success', 'WhatsApp number saved for dispatch alerts!');
                      } catch {
                        showToast('error', 'Failed to update WhatsApp number.');
                      }
                    }}
                    className="w-full sm:w-auto mt-auto px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow cursor-pointer"
                  >
                    Save WhatsApp No
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <Smartphone className="w-4 h-4"/>
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">SMS Handover OTP Codes</div>
                  <div className="text-slate-500 dark:text-slate-400">Receive 6-digit confidential delivery OTP on +91 {currentUser?.phone || 'your phone'}</div>
                </div>
              </div>
              <input type="checkbox" checked={notifPreferences.smsOtp} onChange={(e) => {
                setNotifPreferences({ ...notifPreferences, smsOtp: e.target.checked });
                showToast('info', `SMS OTP alerts ${e.target.checked ? 'enabled' : 'disabled'}`);
            }} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <MessageSquare className="w-4 h-4"/>
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">WhatsApp Tracking Alerts</div>
                  <div className="text-slate-500 dark:text-slate-400">Receive live GPS radar link and rider arrival milestones on WhatsApp</div>
                </div>
              </div>
              <input type="checkbox" checked={notifPreferences.whatsappAlerts} onChange={(e) => {
                setNotifPreferences({ ...notifPreferences, whatsappAlerts: e.target.checked });
                showToast('info', `WhatsApp dispatch alerts ${e.target.checked ? 'enabled' : 'disabled'}`);
            }} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold">
                  <Volume2 className="w-4 h-4"/>
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Audio & Sound Feedback</div>
                  <div className="text-slate-500 dark:text-slate-400">Play pleasant sound effects on order dispatch and OTP confirmation</div>
                </div>
              </div>
              <input type="checkbox" checked={notifPreferences.soundEffects} onChange={(e) => {
                setNotifPreferences({ ...notifPreferences, soundEffects: e.target.checked });
                showToast('info', `Audio feedback ${e.target.checked ? 'enabled' : 'disabled'}`);
            }} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>

            {/* Web Push Notifications (Firebase Cloud Messaging) */}
            <div className="p-4 rounded-2xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/20 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500 text-white flex items-center justify-center shadow-cyan-glow shrink-0">
                    <BellRing className="w-4 h-4"/>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Firebase Cloud Web Push Alerts</span>
                      {pushPermission === 'granted' ? (
                        <span className="text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                          Active ✓
                        </span>
                      ) : pushPermission === 'denied' ? (
                        <span className="text-[10px] bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold px-2 py-0.5 rounded-full border border-rose-500/30">
                          Blocked in Browser
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                          Action Needed
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                      Receive instant desktop & mobile push notifications whenever your order moves through CONFIRMED, PICKED_UP, OUT_FOR_DELIVERY, or DELIVERED.
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {pushPermission === 'granted' ? (
                    <button
                      type="button"
                      onClick={handleEnablePushNotifications}
                      disabled={fcmLoading}
                      className="px-3.5 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      {fcmLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>Refresh Token</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnablePushNotifications}
                      disabled={fcmLoading}
                      className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-xl text-xs font-bold shadow-cyan-glow transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      {fcmLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />}
                      <span>Enable Web Push</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>)}


      {/* Tab: SECURITY */}
      {activeTab === 'SECURITY' && (<div className="space-y-5">
          {/* Linked Google Account Card */}
          <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-cyan-500"/>
              <span>Connected Accounts & Identity</span>
            </h3>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] flex items-center justify-center shadow-xs">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{currentUser?.email || 'Google Account Linked'}</span>
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full">
                      SSL Verified ✓
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Official Google OAuth 2.0 Token Handshake Active
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Update Password Form */}
          <form onSubmit={handleUpdatePassword} className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Lock className="w-5 h-5 text-cyan-500"/>
                <span>Account Password</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Set or change your personal password to log in directly via username/email.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  New Password (Min 6 chars)
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3"/>
                  <input type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" className="w-full pl-9 pr-9 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"/>
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                    {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Confirm New Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3"/>
                  <input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"/>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button type="submit" disabled={!newPassword} className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-cyan-glow transition-all cursor-pointer flex items-center gap-1.5">
                <Key className="w-4 h-4"/>
                <span>Update Password</span>
              </button>
            </div>
          </form>

          {/* Cryptographic Session (Development Only) */}
          {import.meta.env.DEV && (
            <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500 text-white flex items-center justify-center shadow-cyan-glow">
                    <Fingerprint className="w-5 h-5"/>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Active JWT Cryptographic Token</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-extrabold">
                        Active
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      Role: {jwtPayload?.role?.toUpperCase() || 'CUSTOMER'} • Subject: {jwtPayload?.sub || currentUser?.id}
                    </p>
                  </div>
                </div>

                <button type="button" onClick={() => setJwtModalOpen(true)} className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                  <Code className="w-4 h-4"/>
                  <span>Inspect Token</span>
                </button>
              </div>

              {jwtToken && (<div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340] font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Bearer {jwtToken.slice(0, 48)}...{jwtToken.slice(-16)}
                </div>)}
            </div>
          )}
        </div>)}

      {/* JWT Inspector Modal (Development Only) */}
      {import.meta.env.DEV && <JWTInspectorModal isOpen={jwtModalOpen} onClose={() => setJwtModalOpen(false)}/>}

      {/* Add Address Modal */}
      <Modal isOpen={addressModalOpen} onClose={() => setAddressModalOpen(false)} title="Add Saved Address">
        <form onSubmit={handleAddAddress} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Place Tag</label>
            <select value={newAddr.tag} onChange={(e) => setNewAddr({ ...newAddr, tag: e.target.value })} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white">
              <option value="Home">Home</option>
              <option value="Office">Office</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Street Address</label>
            <input type="text" required placeholder="House/Flat No, Building, Street" value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"/>
          </div>

          <div>
            <label className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Locality / Area</label>
            <input type="text" required placeholder="e.g. Koramangala 4th Block, Indiranagar, HSR Layout" value={newAddr.area} onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"/>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddressModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold rounded-xl shadow-cyan-glow cursor-pointer">
              Save Address
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Reset Test Data Modal */}
      <Modal isOpen={resetConfirmOpen} onClose={() => setResetConfirmOpen(false)} title="Purge Test Data & Reset App" subtitle="This will clear all saved sessions, cached deliveries, and reset for a fresh test">
        <div className="space-y-4 text-xs">
          <p className="text-slate-600 dark:text-slate-300">
            Are you sure you want to delete all saved deliveries, demo sessions, and cached records?
          </p>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400">
            ✓ You can immediately sign in with your own Google account or mobile number to test the real delivery flow from scratch.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setResetConfirmOpen(false)} className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={() => {
            clearAllTestData();
            setResetConfirmOpen(false);
        }} className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md cursor-pointer">
              Yes, Purge & Reset Everything
            </button>
          </div>
        </div>
      </Modal>

      {/* Feedback Modal */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} targetName="Nearby Platform" category="APP"/>
    </div>);
};
