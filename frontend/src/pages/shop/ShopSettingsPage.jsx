import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Store, Clock, LogOut, Bell, CheckCircle2 } from 'lucide-react';
import { ThemePalettePicker } from '../../components/common/ThemePalettePicker';
export const ShopSettingsPage = () => {
    const navigate = useNavigate();
    const { currentUser, updateUser, isShopVerified, clearAllTestData, logout, showToast } = useApp();
    const [shopName, setShopName] = useState(currentUser?.shopName || '');
    const [shopCategory, setShopCategory] = useState(currentUser?.shopCategory || 'Groceries & Daily Essentials');
    const [gstin, setGstin] = useState(currentUser?.gstin || '');
    const [shopAddress, setShopAddress] = useState(currentUser?.shopAddress || '');
    const [shopEmail, setShopEmail] = useState(currentUser?.email || '');
    const [shopPhone, setShopPhone] = useState(currentUser?.phone || '');
    const [openTime, setOpenTime] = useState('08:00 AM');
    const [closeTime, setCloseTime] = useState('10:00 PM');
    const [operatingDays, setOperatingDays] = useState('Mon - Sun (All Days)');
    const [notifications, setNotifications] = useState({
        newOrders: true,
        khataReminders: true,
        settlementAlerts: true
    });
    const [resetModalOpen, setResetModalOpen] = useState(false);
    const handleSave = (e) => {
        e.preventDefault();
        updateUser({
            shopName,
            shopCategory,
            gstin,
            shopAddress,
            email: shopEmail.trim().toLowerCase(),
            phone: shopPhone.trim(),
            operatingHours: { open: openTime, close: closeTime, days: operatingDays },
        });
        showToast('success', 'Store settings and contact details saved successfully!');
    };
    return (<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Shop Profile & Operating Settings
            </h1>
            {isShopVerified ? (<span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400"/>
                Verified Merchant ✓
              </span>) : (<span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800/50 flex items-center gap-1">
                ⏳ KYC Under Review
              </span>)}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Update storefront details, commercial GSTIN, store operating timings, and notification alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setResetModalOpen(true)} className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-bold border border-rose-200 dark:border-rose-800/40 transition-colors flex items-center gap-1.5 cursor-pointer">
            <span>Reset Test Data</span>
          </button>

          <button type="button" onClick={() => {
            logout();
            navigate('/');
        }} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#2E3340] text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-50 dark:hover:bg-[#282C37] transition-colors flex items-center gap-1.5 cursor-pointer">
            <LogOut className="w-4 h-4"/> Logout
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Shop Details */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Store className="w-4 h-4 text-cyan-500"/> Business & Store Information
          </h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Shop / Business Name</label>
            <input type="text" value={shopName} onChange={(e) => setShopName(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Store Category</label>
              <select value={shopCategory} onChange={(e) => setShopCategory(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Groceries & Daily Essentials</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Pharmacy & Healthcare</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Sweets, Bakery & Snacks</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Apparel, Boutique & Fabrics</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Electronics & Hardware</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">GSTIN Number</label>
              <input type="text" value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm font-mono uppercase text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Physical Store Address (Pickup Location)</label>
            <input type="text" value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Store Email Address <span className="text-cyan-500 font-normal">(add/update anytime)</span>
              </label>
              <input type="email" value={shopEmail} onChange={(e) => setShopEmail(e.target.value)} placeholder="e.g. store@example.com" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Contact Phone / WhatsApp
              </label>
              <input type="tel" value={shopPhone} onChange={(e) => setShopPhone(e.target.value)} placeholder="10-digit mobile" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-500"/> Operating Hours & Dispatch Window
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Opening Time</label>
              <input type="text" value={openTime} onChange={(e) => setOpenTime(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Closing Time</label>
              <input type="text" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Working Days</label>
              <input type="text" value={operatingDays} onChange={(e) => setOperatingDays(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-500"/> Notification & Ledger Alerts
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">New Delivery Dispatch Alerts</div>
                <div className="text-slate-500 dark:text-slate-400">Audio and screen alert when a new local delivery order is booked</div>
              </div>
              <input type="checkbox" checked={notifications.newOrders} onChange={(e) => setNotifications({ ...notifications, newOrders: e.target.checked })} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">Customer Digital Khata Reminders</div>
                <div className="text-slate-500 dark:text-slate-400">Auto-send WhatsApp balance notifications when credit limit reaches 80%</div>
              </div>
              <input type="checkbox" checked={notifications.khataReminders} onChange={(e) => setNotifications({ ...notifications, khataReminders: e.target.checked })} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>
          </div>
        </div>

        {/* Personalized Color Palette Theme */}
        <ThemePalettePicker />

        <button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold px-8 py-3.5 rounded-2xl shadow-cyan-glow text-sm transition-all cursor-pointer">
          Save Shop Settings
        </button>
      </form>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-2xl p-6 max-w-md w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto text-xl">
              ⚠️
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Purge Storage & Reset App?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              This will erase all test deliveries, customer records, and local storage, providing a clean slate for fresh real-world testing.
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
