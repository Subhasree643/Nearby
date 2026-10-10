import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { FeedbackModal } from './FeedbackModal';
import { RecentlyAccessedNav } from './RecentlyAccessedNav';
import { ThemePaletteButton } from './ThemePaletteButton';
import { NotificationBell } from './NotificationBell';
import { Sun, Moon, LogOut, Search, MessageSquare, ArrowRight, Menu, AlertCircle } from 'lucide-react';
export const AppHeader = ({ onOpenMobileMenu }) => {
    const { currentUser, currentRole, logout, isShopVerified, deliveries, switchRole } = useApp();
    const { isDark, toggleTheme } = useTheme();
    const { language, setLanguage } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const [feedbackOpen, setFeedbackOpen] = useState(false);
    const [searchId, setSearchId] = useState('');
    // Determine effective portal role from URL path
    const effectiveRole = location.pathname.startsWith('/agent')
        ? 'agent'
        : location.pathname.startsWith('/shop')
            ? 'shop'
            : location.pathname.startsWith('/admin')
                ? 'admin'
                : location.pathname.startsWith('/customer')
                    ? 'customer'
                    : currentRole;
    // Find active delivery safely scoped to user role and identity
    const activeDelivery = Array.isArray(deliveries)
        ? deliveries.find((d) => {
            if (!d) return false;
            const isActive = ['AGENT_ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(d.status);
            if (effectiveRole === 'agent') {
                return isActive && (d.agentId === currentUser?.id || d.agent?.id === currentUser?.id);
            }
            if (effectiveRole === 'customer') {
                return (isActive || d.status === 'SEARCHING' || d.status === 'PLACED') &&
                    (!currentUser || d.customerId === currentUser?.id || d.customer?.id === currentUser?.id || d.userId === currentUser?.id);
            }
            if (effectiveRole === 'shop') {
                return (isActive || d.status === 'PLACED') &&
                    (!currentUser || d.shopId === currentUser?.id || d.shop?.id === currentUser?.id);
            }
            return effectiveRole === 'admin' && (isActive || d.status === 'PLACED');
        })
        : null;
    const handleSearch = (e) => {
        e.preventDefault();
        if (searchId.trim()) {
            navigate(effectiveRole === 'agent' ? '/agent/active' : '/customer/tracking', {
                state: { newOrderId: searchId.trim() }
            });
            setSearchId('');
        }
    };
    const handleLogout = () => {
        logout();
        navigate(`/auth/login?role=${effectiveRole}`);
    };
    return (<header className="sticky top-0 z-40 bg-white/95 dark:bg-[#16181F]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#2E3340] transition-colors">
      {/* Top Banner if Shop is Provisional */}
      {effectiveRole === 'shop' && !isShopVerified && (<div className="bg-cyan-500 text-white text-xs px-4 py-1.5 font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <AlertCircle className="w-4 h-4 shrink-0 animate-pulse text-white"/>
            <span>
              <strong>Provisional Status:</strong> Your shop documents are under review by Nearby Ops. Delivery dispatches are operational.
            </span>
          </div>
        </div>)}

      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu Toggle & Search Bar */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          {onOpenMobileMenu && (<button onClick={onOpenMobileMenu} className="lg:hidden p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-[#1F222B]">
              <Menu className="w-5 h-5"/>
            </button>)}

          <form onSubmit={handleSearch} className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"/>
            <input type="text" placeholder="Search by Tracking ID, locality..." value={searchId} onChange={(e) => setSearchId(e.target.value)} className="w-full bg-slate-100 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:border-cyan-500 transition-colors"/>
          </form>
        </div>

        {/* Center: Live Active Delivery Ticker Pill (if in progress) */}
        {activeDelivery && (<Link to={currentRole === 'agent' ? '/agent/active' : '/customer/tracking'} className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 text-xs font-bold hover:bg-cyan-500/20 transition-all shadow-xs">
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping"/>
            <span>Active: #{activeDelivery.id}</span>
            <span className="text-[10px] bg-cyan-500 text-white px-2 py-0.5 rounded-full font-extrabold uppercase">
              {activeDelivery.status.replace('_', ' ')}
            </span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5"/>
          </Link>)}

        {/* Right: Feedback Button, Recently Accessed, Theme Toggle, Profile Info & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Recently Accessed Pages */}
          <RecentlyAccessedNav />

          {/* Universal Feedback Trigger Button */}
          <button onClick={() => setFeedbackOpen(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-[#2E3340] transition-all cursor-pointer" title="Give feedback or review experience">
            <MessageSquare className="w-3.5 h-3.5 text-cyan-500"/>
            <span className="hidden sm:inline">Feedback</span>
          </button>

          {/* Theme Color Palette Picker */}
          <ThemePaletteButton />

          {/* Real-Time Notification Bell Center */}
          <NotificationBell />

          {/* Theme Toggle Button (Light/Dark Mode) */}
          <button onClick={toggleTheme} className="p-2 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-400 transition-all cursor-pointer" title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'} aria-label="Toggle Theme">
            {isDark ? <Sun className="w-4 h-4 text-cyan-400"/> : <Moon className="w-4 h-4 text-slate-700"/>}
          </button>

          {/* Explicit Language Selector: English vs தமிழ் */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] shadow-xs">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                language === 'en'
                  ? 'bg-cyan-500 text-white shadow-cyan-glow font-black'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Switch entire application to English"
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                language === 'ta'
                  ? 'bg-cyan-500 text-white shadow-cyan-glow font-black'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Switch entire application to தமிழ்"
            >
              தமிழ்
            </button>
          </div>

          {/* Dual-role Mode Toggle: Customer <-> Agent */}
          {currentUser?.role !== 'admin' && !currentUser?.roles?.includes('admin') && (currentUser?.roles?.includes('agent') || currentUser?.role === 'agent') && (
            <button
              onClick={async () => {
                const target = effectiveRole === 'agent' ? 'customer' : 'agent';
                const ok = await switchRole(target);
                if (ok) navigate(`/${target}`);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-xs font-bold transition-all cursor-pointer shadow-xs"
              title={`Switch to ${effectiveRole === 'agent' ? 'Customer' : 'Delivery Partner'} Mode`}
            >
              <span>{effectiveRole === 'agent' ? '🛵 Partner Mode' : '📦 Customer Mode'}</span>
              <span className="text-[11px] text-cyan-500 font-extrabold">⇄</span>
            </button>
          )}

          {/* User Profile Pill */}
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340]">
            {currentUser?.avatar ? (<img src={currentUser.avatar} alt={currentUser.fullName || 'User'} className="w-7 h-7 rounded-full ring-1 ring-cyan-400 object-cover"/>) : (<div className="w-7 h-7 rounded-full bg-cyan-500 text-white flex items-center justify-center font-bold text-xs shadow-cyan-glow">
                {currentUser?.fullName?.charAt(0) || currentUser?.username?.charAt(0)?.toUpperCase() || 'U'}
              </div>)}
            <div className="text-left">
              <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate max-w-[120px]">
                {currentUser?.fullName || (currentUser?.username ? `@${currentUser.username}` : (currentUser?.email ? currentUser.email.split('@')[0] : 'User'))}
              </div>
              <div className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold truncate max-w-[120px]">
                {currentUser?.phone
            ? `+91 ${currentUser.phone}`
            : (currentUser?.username
                ? `@${currentUser.username}`
                : (currentUser?.email || 'Verified Account'))}
              </div>
            </div>
          </div>

          {/* Logout Button */}
          <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 text-xs font-semibold border border-slate-200 dark:border-[#2E3340] hover:border-rose-300 transition-all cursor-pointer" title="Logout">
            <LogOut className="w-3.5 h-3.5 text-rose-500"/>
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Feedback Modal */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} targetName="Nearby Hyperlocal Service" category="APP"/>
    </header>);
};
