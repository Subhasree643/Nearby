import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Bike, ShieldCheck, Star, CheckCircle2, LogOut, Mail, Bell } from 'lucide-react';
import { ThemePalettePicker } from '../../components/common/ThemePalettePicker';
import { api } from '../../services/api';

export const AgentProfilePage = () => {
    const navigate = useNavigate();
    const { currentUser, updateUser, agentReviews, clearAllTestData, logout, showToast } = useApp();
    const [ratingFilter, setRatingFilter] = useState('ALL');
    const [resetModalOpen, setResetModalOpen] = useState(false);
    const [gpsPrecision, setGpsPrecision] = useState(true);
    const [soundAlerts, setSoundAlerts] = useState(true);
    const [channelPref, setChannelPref] = useState(currentUser?.notificationChannelPreference || 'BOTH');
    const [waNumber, setWaNumber] = useState(currentUser?.whatsappNumber || currentUser?.phone || '');
    const [agentFullName, setAgentFullName] = useState(currentUser?.fullName || '');
    const [agentEmail, setAgentEmail] = useState(currentUser?.email || '');
    const [agentPhone, setAgentPhone] = useState(currentUser?.phone || '');
    const [agentVehicle, setAgentVehicle] = useState(currentUser?.vehicleNo || '');
    const [agentSaving, setAgentSaving] = useState(false);
    const handleSaveProfile = (e) => {
        e.preventDefault();
        setAgentSaving(true);
        updateUser({
            fullName: agentFullName.trim(),
            email: agentEmail.trim().toLowerCase(),
            phone: agentPhone.trim(),
            vehicleNo: agentVehicle.trim().toUpperCase()
        });
        setAgentSaving(false);
        showToast('success', 'Profile and contact information updated successfully!', 'Profile Saved ✓');
    };
    const filteredReviews = agentReviews.filter((r) => ratingFilter === 'ALL' ? true : r.rating === ratingFilter);
    const avgRating = agentReviews.length > 0
        ? (agentReviews.reduce((acc, r) => acc + r.rating, 0) / agentReviews.length).toFixed(1)
        : '5.0';
    const starCounts = {
        5: agentReviews.filter((r) => r.rating === 5).length,
        4: agentReviews.filter((r) => r.rating === 4).length,
        3: agentReviews.filter((r) => r.rating === 3).length,
        2: agentReviews.filter((r) => r.rating === 2).length,
        1: agentReviews.filter((r) => r.rating === 1).length,
    };
    return (<div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Profile Card */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {currentUser?.avatar ? (<img src={currentUser.avatar} alt="Agent" className="w-20 h-20 rounded-3xl object-cover ring-4 ring-cyan-500/30 shadow-md"/>) : (<div className="w-20 h-20 rounded-3xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-200 flex items-center justify-center font-bold text-2xl border border-cyan-300 dark:border-cyan-800/40">
              {currentUser?.fullName?.charAt(0) || 'D'}
            </div>)}

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">{currentUser?.fullName || 'Active Driver'}</h1>
              <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400"/> Verified Partner
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>{currentUser?.phone ? `+91 ${currentUser.phone}` : 'Phone Not Registered'}</span>
              <span>•</span>
              <span>{currentUser?.email || 'No email attached'}</span>
            </p>
            <div className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 pt-1">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500"/>
              <span>{avgRating} Average Rating ({agentReviews.length} Reviews)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setResetModalOpen(true)} className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-bold border border-rose-200 dark:border-rose-800/40 transition-colors cursor-pointer">
            <span>Reset Test Data</span>
          </button>

          <button onClick={() => {
            logout();
            navigate('/auth/login?role=agent');
        }} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2E3340] text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-50 dark:hover:bg-[#282C37] transition-colors flex items-center gap-1.5 cursor-pointer">
            <LogOut className="w-4 h-4"/> Logout
          </button>
        </div>
      </div>

      {/* Vehicle & Verification KYC Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Vehicle */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-7 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Bike className="w-4 h-4 text-cyan-500"/> Registered Vehicle Information
          </h2>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
              <span className="text-slate-400 block font-bold text-[10px] uppercase">Vehicle Number</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{currentUser?.vehicleNo || 'Not Registered'}</span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
              <span className="text-slate-400 block font-bold text-[10px] uppercase">Model</span>
              <span className="font-bold text-slate-900 dark:text-white text-sm">{currentUser?.vehicleModel || 'Two Wheeler'}</span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340] col-span-2">
              <span className="text-slate-400 block font-bold text-[10px] uppercase">Insurance Policy</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{currentUser?.insuranceNo || 'Pending KYC Submission'}</span>
            </div>
          </div>
        </div>

        {/* GPS Telemetry & Permissions */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-7 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400"/> GPS Telemetry & Alerts
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">High Precision GPS Hardware</div>
                <div className="text-slate-500 dark:text-slate-400">Streams live GPS coordinates to customer map every 2s</div>
              </div>
              <input type="checkbox" checked={gpsPrecision} onChange={(e) => {
            setGpsPrecision(e.target.checked);
            showToast('info', `GPS precision mode ${e.target.checked ? 'enabled' : 'disabled'}`);
        }} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">Audio Dispatch Chimes</div>
                <div className="text-slate-500 dark:text-slate-400">Play alert tone on incoming order pickup request</div>
              </div>
              <input type="checkbox" checked={soundAlerts} onChange={(e) => {
            setSoundAlerts(e.target.checked);
            showToast('info', `Sound alerts ${e.target.checked ? 'enabled' : 'disabled'}`);
        }} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>
          </div>
        </div>
      </div>

      {/* Account & Contact Settings (Add / Update Email after phone signup) */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Mail className="w-4 h-4 text-cyan-500"/> Account Contact & Email Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              If you registered via mobile OTP, add your email address below to enable Google Sign-In and monthly tax invoices.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input type="text" value={agentFullName} onChange={(e) => setAgentFullName(e.target.value)} placeholder="Rider Name" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Email Address <span className="text-cyan-500 font-normal lowercase">(add/update anytime)</span>
              </label>
              <input type="email" value={agentEmail} onChange={(e) => setAgentEmail(e.target.value)} placeholder="e.g. rider@gmail.com" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Mobile Number
              </label>
              <input type="tel" value={agentPhone} onChange={(e) => setAgentPhone(e.target.value)} placeholder="10-digit mobile" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Vehicle Registration Number
              </label>
              <input type="text" value={agentVehicle} onChange={(e) => setAgentVehicle(e.target.value)} placeholder="e.g. KA 04 EQ 4819" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs uppercase font-mono text-slate-900 dark:text-white"/>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={agentSaving} className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2.5 px-5 rounded-xl shadow-cyan-glow text-xs cursor-pointer transition-all">
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>

      {/* Notification Channel Preference Card (WhatsApp / Email / Both / None) */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500 text-white flex items-center justify-center font-bold shadow-cyan-glow">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">New Dispatch Alert Channel</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Receive instant alerts on WhatsApp or Email when high-paying parcel runs open in your zone</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: 'BOTH', label: 'WhatsApp & Email', desc: 'Recommended for Fleet', icon: '⚡' },
            { id: 'WHATSAPP', label: 'WhatsApp Only', desc: 'Direct Message', icon: '💬' },
            { id: 'EMAIL', label: 'Email Only', desc: 'Daily Digests', icon: '✉️' },
            { id: 'NONE', label: 'In-App Radar Only', desc: 'Active Map Screen', icon: '🔕' }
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
                    showToast('success', `Dispatch channel set to ${ch.label}!`);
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
          <div className="pt-2 border-t border-slate-100 dark:border-[#2E3340] flex flex-col sm:flex-row items-center gap-3">
            <div className="w-full sm:flex-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Partner WhatsApp Number (with Country Code)
              </label>
              <input
                type="tel"
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="e.g. 919876543210"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await api.updateProfile({ whatsappNumber: waNumber.trim() });
                  showToast('success', 'Partner WhatsApp number saved!');
                } catch {
                  showToast('error', 'Failed to save WhatsApp number.');
                }
              }}
              className="w-full sm:w-auto mt-auto px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow cursor-pointer"
            >
              Save WhatsApp No
            </button>
          </div>
        )}
      </div>

      {/* Personalized Color Palette Theme */}
      <ThemePalettePicker />

      {/* Customer Reviews & Feedback Section */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-500"/>
              Customer Reviews & Feedback Ratings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Every rating and comment given by customers upon successful drop-off</p>
          </div>

          {/* Filter by star rating */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340] text-xs font-bold">
            <button onClick={() => setRatingFilter('ALL')} className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${ratingFilter === 'ALL' ? 'bg-cyan-500 text-white shadow-cyan-glow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
              All ({agentReviews.length})
            </button>
            <button onClick={() => setRatingFilter(5)} className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer ${ratingFilter === 5 ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
              5 ★ ({starCounts[5]})
            </button>
            <button onClick={() => setRatingFilter(4)} className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer ${ratingFilter === 4 ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
              4 ★ ({starCounts[4]})
            </button>
          </div>
        </div>

        {/* Rating Breakdown Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-3xl">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="text-4xl font-black text-slate-900 dark:text-white font-mono">{avgRating}</div>
            <div className="flex items-center gap-1 my-1.5">
              {[...Array(5)].map((_, i) => (<Star key={i} className="w-4 h-4 text-amber-500 fill-amber-500"/>))}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Based on {agentReviews.length} customer ratings</div>
          </div>

          <div className="md:col-span-2 space-y-2 text-xs">
            {[5, 4, 3, 2, 1].map((stars) => {
            const count = starCounts[stars] || 0;
            const percent = Math.round((count / (agentReviews.length || 1)) * 100);
            return (<div key={stars} className="flex items-center gap-3">
                  <span className="w-8 font-bold text-slate-700 dark:text-slate-300">{stars} ★</span>
                  <div className="flex-1 h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${percent}%` }}/>
                  </div>
                  <span className="w-10 text-right font-mono text-slate-500 dark:text-slate-400 text-[11px]">{count}</span>
                </div>);
        })}
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {filteredReviews.length === 0 ? (<div className="p-8 text-center text-xs text-slate-400">
              No reviews matching {ratingFilter} ★ filter.
            </div>) : (filteredReviews.map((rev) => (<div key={rev.id} className="p-5 rounded-2xl bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] shadow-xs space-y-2.5 hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-200 font-bold text-xs flex items-center justify-center border border-cyan-300 dark:border-cyan-800/40">
                      {rev.customerName.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white">{rev.customerName}</div>
                      <div className="text-[10px] text-slate-400">Order #{rev.orderId}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (<Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300 dark:text-slate-600'}`}/>))}
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">"{rev.comment}"</p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-[#2E3340]">
                  <div className="flex flex-wrap gap-1.5">
                    {rev.tags?.map((t, idx) => (<span key={idx} className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 font-bold px-2 py-0.5 rounded-md text-[10px]">
                        ✓ {t}
                      </span>))}
                  </div>
                  <span>{rev.date}</span>
                </div>
              </div>)))}
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-2xl p-6 max-w-md w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto text-xl">
              ⚠️
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Purge Storage & Reset App?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              This will erase all test deliveries, driver logs, and local storage, providing a clean slate for fresh real-world testing.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setResetModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={() => {
                clearAllTestData();
                setResetModalOpen(false);
                navigate('/');
            }} className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer">
                Purge All Test Data
              </button>
            </div>
          </div>
        </div>)}
    </div>);
};
