import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Package, Compass, History, CreditCard, User, Send, Bike, Store, ShieldAlert, Layers, HeartHandshake, DollarSign, FileCheck, BarChart3, Settings, MessageSquareWarning, LogOut, ChevronLeft, ChevronRight, Star, Users } from 'lucide-react';
export const Sidebar = ({ collapsed = false, onToggleCollapse }) => {
    const { currentUser, currentRole, logout, deliveries, approvals, complaints } = useApp();
    const { t } = useLanguage();
    const location = useLocation();
    const navigate = useNavigate();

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

    const pendingApprovalsCount = Array.isArray(approvals)
        ? approvals.filter((a) => a && a.status === 'PENDING').length
        : 0;

    const openComplaintsCount = Array.isArray(complaints)
        ? complaints.filter((c) => c && c.status === 'OPEN').length
        : 0;
    const getNavItems = () => {
        switch (effectiveRole) {
            case 'customer':
                return [
                    { label: t('navHomeDashboard'), path: '/customer', icon: <Package className="w-4 h-4"/> },
                    { label: t('navLocalShops'), path: '/customer/shops', icon: <Store className="w-4 h-4"/> },
                    { label: t('navSendParcel'), path: '/customer/send', icon: <Send className="w-4 h-4"/>, highlight: true },
                    { label: t('navMultiStopErrands'), path: '/customer/errands', icon: <Layers className="w-4 h-4"/> },
                    { label: t('navLiveGpsTracking'), path: '/customer/tracking', icon: <Compass className="w-4 h-4"/>, badge: activeDelivery ? 'Live' : undefined },
                    { label: t('navOrderHistory'), path: '/customer/orders', icon: <History className="w-4 h-4"/> },
                    { label: t('navDigitalKhata'), path: '/customer/khata', icon: <CreditCard className="w-4 h-4"/> },
                    { label: t('navMyProfile'), path: '/customer/profile', icon: <User className="w-4 h-4"/> },
                ];
            case 'agent':
                return [
                    { label: t('navTripRadar'), path: '/agent', icon: <Bike className="w-4 h-4"/> },
                    { label: t('navActiveDelivery'), path: '/agent/active', icon: <Compass className="w-4 h-4"/>, highlight: true, badge: activeDelivery ? 'Active' : undefined },
                    { label: t('navBatchRoute'), path: '/agent/batch', icon: <Layers className="w-4 h-4"/> },
                    { label: t('navPreferredShops'), path: '/agent/preferred-shops', icon: <HeartHandshake className="w-4 h-4"/> },
                    { label: t('navEarningsCod'), path: '/agent/earnings', icon: <DollarSign className="w-4 h-4"/> },
                    { label: t('navRiderProfile'), path: '/agent/profile', icon: <Star className="w-4 h-4"/> },
                ];
            case 'shop':
                return [
                    { label: t('navMerchantHome'), path: '/shop', icon: <Store className="w-4 h-4"/> },
                    { label: t('navNewDispatch'), path: '/shop/create-request', icon: <Send className="w-4 h-4"/>, highlight: true },
                    { label: t('navDigitalKhata'), path: '/shop/khata', icon: <CreditCard className="w-4 h-4"/> },
                    { label: t('navStoreAnalytics'), path: '/shop/analytics', icon: <BarChart3 className="w-4 h-4"/> },
                    { label: t('navShopSettings'), path: '/shop/settings', icon: <Settings className="w-4 h-4"/> },
                ];
            case 'admin':
                return [
                    { label: t('navControlTower'), path: '/admin', icon: <ShieldAlert className="w-4 h-4"/> },
                    { label: t('navManageUsers'), path: '/admin/users', icon: <Users className="w-4 h-4"/> },
                    { label: t('navSmartInsights'), path: '/admin/insights', icon: <BarChart3 className="w-4 h-4"/>, badge: 'AI Live' },
                    { label: t('navKycApprovals'), path: '/admin/approvals', icon: <FileCheck className="w-4 h-4"/>, count: pendingApprovalsCount },
                    { label: t('navAllDispatches'), path: '/admin/requests', icon: <Layers className="w-4 h-4"/> },
                    { label: t('navCodFinancials'), path: '/admin/financials', icon: <DollarSign className="w-4 h-4"/> },
                    { label: t('navComplaintsHub'), path: '/admin/complaints', icon: <MessageSquareWarning className="w-4 h-4"/>, count: openComplaintsCount },
                    { label: t('navAdminSettings'), path: '/admin/settings', icon: <Settings className="w-4 h-4"/> },
                ];
            default:
                return [];
        }
    };
    const navItems = getNavItems();
    const roleLabels = {
        customer: { title: t('navCustomerPortal'), badge: 'Customer', color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
        agent: { title: t('navDeliveryFleet'), badge: 'Verified Rider', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
        shop: { title: t('navMerchantHub'), badge: 'Store Partner', color: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20' },
        admin: { title: t('navOpsControlTower'), badge: 'Super Admin', color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
    };
    const handleLogout = () => {
        logout();
        navigate(`/auth/login?role=${effectiveRole}`);
    };
    return (<aside className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-[#16181F] border-r border-slate-200 dark:border-[#2E3340] transition-all duration-300 z-30 ${collapsed ? 'w-20' : 'w-64'}`}>
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-[#2E3340]">
        <Link to="/" className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-cyan-400 flex items-center justify-center shadow-cyan-glow shrink-0">
            <Package className="w-5 h-5 text-white font-bold"/>
          </div>
          {!collapsed && (<div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">Nearby</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                Hyperlocal Logistics
              </span>
            </div>)}
        </Link>

        {onToggleCollapse && (<button onClick={onToggleCollapse} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1F222B] transition-colors cursor-pointer" title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}>
            {collapsed ? <ChevronRight className="w-4 h-4"/> : <ChevronLeft className="w-4 h-4"/>}
          </button>)}
      </div>

      {/* Role Badge Indicator */}
      {!collapsed && (<div className="px-4 py-3 border-b border-slate-100 dark:border-[#2E3340]/80">
          <div className={`flex items-center justify-between px-3 py-1.5 rounded-xl border text-xs font-bold ${roleLabels[currentRole].color}`}>
            <span>{roleLabels[currentRole].title}</span>
            <span className="w-2 h-2 rounded-full bg-current animate-pulse"/>
          </div>
        </div>)}

      {/* Navigation Items */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto scrollbar-none">
        {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== `/${currentRole}` && location.pathname.startsWith(item.path));
            return (<Link key={item.path} to={item.path} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group relative cursor-pointer ${isActive
                    ? 'bg-cyan-500 text-white font-bold shadow-cyan-glow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1F222B]'} ${collapsed ? 'justify-center' : ''}`} title={collapsed ? item.label : undefined}>
              <div className={`${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-cyan-500'}`}>
                {item.icon}
              </div>

              {!collapsed && (<div className="flex-1 flex items-center justify-between truncate">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (<span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase ${isActive ? 'bg-white text-cyan-600' : 'bg-cyan-500/20 text-cyan-500'}`}>
                      {item.badge}
                    </span>)}
                  {typeof item.count === 'number' && item.count > 0 && (<span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-rose-500 text-white">
                      {item.count}
                    </span>)}
                </div>)}
            </Link>);
        })}
      </div>

      {/* User Footer Card */}
      <div className="p-3 border-t border-slate-200 dark:border-[#2E3340]">
        <div className={`flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-[#1F222B] border border-slate-200/80 dark:border-[#2E3340] ${collapsed ? 'justify-center' : ''}`}>
          <div className="flex items-center gap-2.5 overflow-hidden">
            {currentUser?.avatar ? (<img src={currentUser.avatar} alt={currentUser.fullName || 'User'} className="w-8 h-8 rounded-lg ring-1 ring-cyan-400 object-cover shrink-0"/>) : (<div className="w-8 h-8 rounded-lg bg-cyan-500 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-cyan-glow">
                {currentUser?.fullName?.charAt(0) || currentUser?.username?.charAt(0)?.toUpperCase() || 'U'}
              </div>)}
            {!collapsed && (<div className="truncate text-left">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {currentUser?.fullName || (currentUser?.username ? `@${currentUser.username}` : (currentUser?.email ? currentUser.email.split('@')[0] : 'User'))}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {currentUser?.phone
                ? `+91 ${currentUser.phone}`
                : (currentUser?.username
                    ? `@${currentUser.username}`
                    : (currentUser?.email || 'Verified Account'))}
                </div>
              </div>)}
          </div>

          {!collapsed && (<button onClick={handleLogout} className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-[#282C37] transition-colors cursor-pointer" title="Logout">
              <LogOut className="w-4 h-4"/>
            </button>)}
        </div>
      </div>
    </aside>);
};
