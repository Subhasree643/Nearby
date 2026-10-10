import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Package, Send, Compass, History, CreditCard, User, Bike, Layers, DollarSign, Store, BarChart3, ShieldAlert, FileCheck } from 'lucide-react';
export const MobileBottomNav = () => {
    const { currentRole, deliveries } = useApp();
    const location = useLocation();
    const activeDelivery = deliveries.find((d) => d.status === 'ACCEPTED' || d.status === 'PICKED_UP' || d.status === 'IN_TRANSIT' || d.status === 'PLACED');
    const getMobileLinks = () => {
        switch (currentRole) {
            case 'customer':
                return [
                    { label: 'Home', path: '/customer', icon: <Package className="w-5 h-5"/> },
                    { label: 'Send', path: '/customer/send', icon: <Send className="w-5 h-5"/>, highlight: true },
                    { label: 'Track', path: '/customer/tracking', icon: <Compass className="w-5 h-5"/>, badge: activeDelivery ? '●' : undefined },
                    { label: 'Orders', path: '/customer/orders', icon: <History className="w-5 h-5"/> },
                    { label: 'Khata', path: '/customer/khata', icon: <CreditCard className="w-5 h-5"/> },
                ];
            case 'agent':
                return [
                    { label: 'Feed', path: '/agent', icon: <Bike className="w-5 h-5"/> },
                    { label: 'Active', path: '/agent/active', icon: <Compass className="w-5 h-5"/>, highlight: true },
                    { label: 'Batches', path: '/agent/batch', icon: <Layers className="w-5 h-5"/> },
                    { label: 'Earnings', path: '/agent/earnings', icon: <DollarSign className="w-5 h-5"/> },
                    { label: 'Profile', path: '/agent/profile', icon: <User className="w-5 h-5"/> },
                ];
            case 'shop':
                return [
                    { label: 'Home', path: '/shop', icon: <Store className="w-5 h-5"/> },
                    { label: 'Dispatch', path: '/shop/create-request', icon: <Send className="w-5 h-5"/>, highlight: true },
                    { label: 'Khata', path: '/shop/khata', icon: <CreditCard className="w-5 h-5"/> },
                    { label: 'Analytics', path: '/shop/analytics', icon: <BarChart3 className="w-5 h-5"/> },
                ];
            case 'admin':
                return [
                    { label: 'Tower', path: '/admin', icon: <ShieldAlert className="w-5 h-5"/> },
                    { label: 'KYC', path: '/admin/approvals', icon: <FileCheck className="w-5 h-5"/> },
                    { label: 'Orders', path: '/admin/requests', icon: <Layers className="w-5 h-5"/> },
                    { label: 'COD', path: '/admin/financials', icon: <DollarSign className="w-5 h-5"/> },
                ];
            default:
                return [];
        }
    };
    const links = getMobileLinks();
    if (links.length === 0)
        return null;
    return (<div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#12141A]/95 backdrop-blur-lg border-t border-slate-200 dark:border-[#2E3340] px-2 py-1.5 shadow-2xl transition-colors">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {links.map((link) => {
            const isActive = location.pathname === link.path;
            return (<Link key={link.path} to={link.path} className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative ${isActive
                    ? 'text-cyan-600 dark:text-cyan-400 font-extrabold'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}>
              <div className="relative">
                {link.highlight ? (<div className={`p-2 rounded-xl -mt-4 shadow-cyan-glow transition-transform ${isActive ? 'bg-cyan-400 scale-110 text-slate-950 font-bold' : 'bg-cyan-500 text-white font-bold'}`}>
                    {link.icon}
                  </div>) : (link.icon)}
                {link.badge && (<span className="absolute -top-1 -right-1 text-cyan-500 dark:text-cyan-400 animate-ping font-black text-xs">
                    {link.badge}
                  </span>)}
              </div>
              <span className={`text-[10px] mt-0.5 ${link.highlight ? 'font-bold text-cyan-600 dark:text-cyan-300' : ''}`}>
                {link.label}
              </span>
            </Link>);
        })}
      </div>
    </div>);
};
