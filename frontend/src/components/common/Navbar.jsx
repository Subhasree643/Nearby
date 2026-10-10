import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { Package, Compass, History, CreditCard, User, Send, Bike, Store, ShieldAlert, Layers, HeartHandshake, DollarSign, FileCheck, BarChart3, Settings, MessageSquareWarning, LogOut, Menu, X, AlertCircle, Star, Sun, Moon, Plus, Users } from 'lucide-react';
export const Navbar = () => {
    const { currentUser, currentRole, logout, isShopVerified, deliveries, approvals, complaints } = useApp();
    const { isDark, toggleTheme } = useTheme();
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    // Find active delivery for ticker pill
    const activeDelivery = deliveries.find((d) => d.status === 'ACCEPTED' || d.status === 'PICKED_UP' || d.status === 'IN_TRANSIT' || d.status === 'PLACED');
    const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;
    const openComplaintsCount = complaints.filter((c) => c.status === 'OPEN').length;
    const getNavLinks = () => {
        switch (currentRole) {
            case 'customer':
                return [
                    { label: 'Home', path: '/customer', icon: <Package className="w-3.5 h-3.5"/> },
                    { label: 'Send Parcel', path: '/customer/send', icon: <Send className="w-3.5 h-3.5"/>, highlight: true },
                    { label: 'Errand Chain', path: '/customer/errands', icon: <Layers className="w-3.5 h-3.5"/> },
                    { label: 'Live Tracking', path: '/customer/tracking', icon: <Compass className="w-3.5 h-3.5"/>, badge: activeDelivery ? 'Live' : undefined },
                    { label: 'Orders', path: '/customer/orders', icon: <History className="w-3.5 h-3.5"/> },
                    { label: 'Digital Khata', path: '/customer/khata', icon: <CreditCard className="w-3.5 h-3.5"/> },
                    { label: 'Profile', path: '/customer/profile', icon: <User className="w-3.5 h-3.5"/> },
                ];
            case 'agent':
                return [
                    { label: 'Dashboard', path: '/agent', icon: <Bike className="w-3.5 h-3.5"/> },
                    { label: 'Active Delivery', path: '/agent/active', icon: <Compass className="w-3.5 h-3.5"/>, highlight: true, badge: activeDelivery ? 'Active' : undefined },
                    { label: 'Batch Route', path: '/agent/batch', icon: <Layers className="w-3.5 h-3.5"/> },
                    { label: 'Preferred Shops', path: '/agent/preferred-shops', icon: <HeartHandshake className="w-3.5 h-3.5"/> },
                    { label: 'Earnings & COD', path: '/agent/earnings', icon: <DollarSign className="w-3.5 h-3.5"/> },
                    { label: 'Profile & Ratings', path: '/agent/profile', icon: <Star className="w-3.5 h-3.5"/> },
                ];
            case 'shop':
                return [
                    { label: 'Dashboard', path: '/shop', icon: <Store className="w-3.5 h-3.5"/> },
                    { label: 'New Request', path: '/shop/create-request', icon: <Send className="w-3.5 h-3.5"/>, highlight: true },
                    { label: 'Digital Khata', path: '/shop/khata', icon: <CreditCard className="w-3.5 h-3.5"/> },
                    { label: 'Analytics', path: '/shop/analytics', icon: <BarChart3 className="w-3.5 h-3.5"/> },
                    { label: 'Shop Settings', path: '/shop/settings', icon: <Settings className="w-3.5 h-3.5"/> },
                ];
            case 'admin':
                return [
                    { label: 'Control Tower', path: '/admin', icon: <ShieldAlert className="w-3.5 h-3.5"/> },
                    { label: 'Manage Users', path: '/admin/users', icon: <Users className="w-3.5 h-3.5"/> },
                    { label: 'Smart Insights', path: '/admin/insights', icon: <BarChart3 className="w-3.5 h-3.5"/>, badge: 'AI Live' },
                    { label: 'KYC Approvals', path: '/admin/approvals', icon: <FileCheck className="w-3.5 h-3.5"/>, count: pendingApprovalsCount },
                    { label: 'Dispatches', path: '/admin/requests', icon: <Layers className="w-3.5 h-3.5"/> },
                    { label: 'COD Financials', path: '/admin/financials', icon: <DollarSign className="w-3.5 h-3.5"/> },
                    { label: 'Complaints', path: '/admin/complaints', icon: <MessageSquareWarning className="w-3.5 h-3.5"/>, count: openComplaintsCount },
                ];
            default:
                return [];
        }
    };
    const links = getNavLinks();
    const handleLogout = () => {
        logout();
        navigate(`/auth/login?role=${currentRole}`);
    };
    return (<header className="sticky top-0 z-50 bg-white/95 dark:bg-[#12141A]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#2E3340] text-slate-900 dark:text-white shadow-md transition-colors duration-200">
      {/* Top Banner if Shop is Provisional */}
      {currentRole === 'shop' && !isShopVerified && (<div className="bg-cyan-500 text-white text-xs px-4 py-1.5 font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <AlertCircle className="w-4 h-4 shrink-0 animate-pulse text-white"/>
            <span>
              <strong>Provisional Status:</strong> Your shop documents are under review by Nearby Ops. Delivery dispatches are operational.
            </span>
          </div>
        </div>)}

      {/* Main Navbar Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-cyan-400 flex items-center justify-center shadow-cyan-glow transform group-hover:scale-105 transition-all">
                <Package className="w-5 h-5 text-white font-bold"/>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white group-hover:text-cyan-500 transition-colors">Nearby</span>
                  <span className="w-2 h-2 rounded-full bg-cyan-500 inline-block animate-pulse"></span>
                </div>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1">
            {links.map((link) => {
            const isActive = location.pathname === link.path || (link.path !== `/${currentRole}` && location.pathname.startsWith(link.path));
            return (<Link key={link.path} to={link.path} className={`relative flex items-center gap-2 px-3 py-2 text-xs font-semibold tracking-wide transition-all ${isActive
                    ? 'text-slate-900 dark:text-white font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1F222B] rounded-lg'}`}>
                  {link.icon}
                  <span>{link.label}</span>
                  {link.badge && (<span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-cyan-500 text-white uppercase animate-pulse">
                      {link.badge}
                    </span>)}
                  {typeof link.count === 'number' && link.count > 0 && (<span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-rose-500 text-white">
                      {link.count}
                    </span>)}

                  {/* Active bottom underline indicator bar */}
                  {isActive && (<span className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-cyan-400 to-cyan-500 rounded-full shadow-cyan-glow"/>)}
                </Link>);
        })}
          </nav>

          {/* Right Section: Primary Action Button, Theme Toggle, User Profile & Logout */}
          <div className="flex items-center gap-3">
            {/* Primary Action Button */}
            {currentRole === 'customer' && (<Link to="/customer/send" className="hidden sm:inline-flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-cyan-glow transition-all transform hover:-translate-y-0.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5 stroke-[3]"/>
                <span>Send Parcel</span>
              </Link>)}

            {/* Theme Toggle */}
            <button onClick={toggleTheme} className="p-2 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-300 transition-all shadow-xs cursor-pointer" title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'} aria-label="Toggle Theme">
              {isDark ? <Sun className="w-4 h-4 text-cyan-400"/> : <Moon className="w-4 h-4 text-slate-700"/>}
            </button>

            {/* User Profile Pill */}
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340]">
              {currentUser?.avatar ? (<img src={currentUser.avatar} alt={currentUser.fullName || 'User'} className="w-7 h-7 rounded-full ring-2 ring-cyan-400 object-cover"/>) : (<div className="w-7 h-7 rounded-full bg-cyan-500 text-white flex items-center justify-center font-bold text-xs">
                  {currentUser?.fullName?.charAt(0) || currentUser?.username?.charAt(0)?.toUpperCase() || 'U'}
                </div>)}
              <div className="text-left">
                <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate max-w-[110px]">
                  {currentUser?.fullName || (currentUser?.username ? `@${currentUser.username}` : (currentUser?.email ? currentUser.email.split('@')[0] : 'User'))}
                </div>
                <div className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold truncate max-w-[110px]">
                  {currentUser?.phone
            ? `+91 ${currentUser.phone}`
            : (currentUser?.username
                ? `@${currentUser.username}`
                : (currentUser?.email || 'Verified Account'))}
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-rose-50 dark:hover:bg-rose-950/80 text-slate-600 dark:text-slate-200 hover:text-rose-600 text-xs font-semibold border border-slate-200 dark:border-[#2E3340] hover:border-rose-300 transition-all cursor-pointer" title="Logout">
              <LogOut className="w-3.5 h-3.5 text-rose-500"/>
              <span className="hidden sm:inline">Logout</span>
            </button>

            {/* Mobile Hamburger Button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 text-slate-600 dark:text-slate-200 hover:text-slate-900 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1F222B] transition-colors">
              {mobileMenuOpen ? <X className="w-6 h-6"/> : <Menu className="w-6 h-6"/>}
            </button>
          </div>
        </div>
      </div>
    </header>);
};
