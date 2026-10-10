import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ShieldAlert, FileCheck, Package, Calendar, Search, Download, Users, CheckCircle2, Clock, Bike, Store, ArrowRight, MapPin } from 'lucide-react';
import { api } from '../../services/api';

export const AdminDashboard = () => {
    const { deliveries, approvals, complaints, codReconciliations, availableDrivers, registeredUsers } = useApp();
    const { t } = useLanguage();
    const [period, setPeriod] = useState('TODAY');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [activeTab, setActiveTab] = useState('ORDERS'); // 'ORDERS' | 'USERS'
    const [userSearchTerm, setUserSearchTerm] = useState('');
    const [userRoleFilter, setUserRoleFilter] = useState('ALL');
    const [serverUsers, setServerUsers] = useState(null);

    // Fetch live MongoDB users for Admin Overview
    const loadUsers = async () => {
        try {
            const res = await api.getAdminUsers();
            if (res && res.success && Array.isArray(res.data)) {
                setServerUsers(res.data);
            }
        } catch (err) {
            console.warn('Could not fetch server users in Admin Dashboard:', err);
        }
    };

    React.useEffect(() => {
        loadUsers();
    }, []);

    const allUsers = React.useMemo(() => {
        if (serverUsers && Array.isArray(serverUsers) && serverUsers.length > 0) {
            return serverUsers;
        }
        return Object.values(registeredUsers);
    }, [serverUsers, registeredUsers]);

    const filteredUsers = React.useMemo(() => {
        return allUsers.filter(u => {
            if (userRoleFilter !== 'ALL') {
                if (userRoleFilter === 'customer') {
                    if (u.role === 'admin') return false;
                    if (u.role !== 'customer' && !u.roles?.includes('customer')) return false;
                } else if (userRoleFilter === 'agent') {
                    if (u.role !== 'agent' && !u.roles?.includes('agent')) return false;
                } else if (u.role !== userRoleFilter) {
                    return false;
                }
            }
            if (userSearchTerm.trim()) {
                const q = userSearchTerm.toLowerCase().trim();
                const matchName = u.fullName?.toLowerCase().includes(q);
                const matchUsername = u.username?.toLowerCase().includes(q);
                const matchEmail = u.email?.toLowerCase().includes(q);
                const matchPhone = u.phone?.includes(q);
                return matchName || matchUsername || matchEmail || matchPhone;
            }
            return true;
        });
    }, [allUsers, userRoleFilter, userSearchTerm]);

    const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;
    const openComplaintsCount = complaints.filter((c) => c.status !== 'RESOLVED').length;
    const totalDeliveries = deliveries.length;
    const activeRidersCount = availableDrivers?.length || allUsers.filter((u) => u.role === 'agent').length;
    const activeRiders = `${activeRidersCount} Riders`;
    const platformRevenue = deliveries.reduce((acc, d) => acc + (d.fare?.platformFee || 5), 0);
    // Filtered deliveries list for analytics table
    const filteredDeliveries = deliveries.filter((d) => {
        if (!d) return false;
        const matchesSearch = (d.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (d.itemDescription || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (d.pickupAddress?.area || d.pickupAddress?.street || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (d.dropAddress?.area || d.dropAddress?.street || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (d.agentName && d.agentName.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
        return matchesSearch && matchesStatus;
    });
    // Excel (.csv) Export Handler
    const handleExportExcel = () => {
        const headers = [
            'Order ID',
            'Item Description',
            'Pickup Area',
            'Drop Area',
            'Status',
            'Rider Name',
            'Total Fare (INR)',
            'Payment Method',
            'Placed Time'
        ];
        const rows = filteredDeliveries.map((d) => [
            `"${d.id || ''}"`,
            `"${(d.itemDescription || '').replace(/"/g, '""')}"`,
            `"${d.pickupAddress?.area || d.pickupAddress?.street || 'Local Hub'}"`,
            `"${d.dropAddress?.area || d.dropAddress?.street || 'Customer Locality'}"`,
            `"${d.status || ''}"`,
            `"${d.agentName || 'Unassigned'}"`,
            d.fare?.total || 0,
            `"${d.paymentMethod || 'COD'}"`,
            `"${d.timestamps?.placed || ''}"`
        ]);
        const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `Nearby_Platform_Orders_Report_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-200 dark:border-[#2E3340] transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-500 dark:text-cyan-400 uppercase tracking-wider mb-1">
            <ShieldAlert className="w-4 h-4 text-cyan-500 dark:text-cyan-400"/> Operations Control Tower
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Nearby Platform Admin Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#E2E8F0] mt-1 max-w-xl">
            Live operational monitoring across active service zones. Review partner approvals, audit rider COD remittances, and download financial reports.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap">
          <Link to="/admin/settings" className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white text-xs font-bold rounded-xl border border-slate-200 dark:border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer" title="Service Zones Manager">
            <MapPin className="w-4 h-4 text-cyan-500 dark:text-cyan-400"/>
            <span>Service Zones</span>
          </Link>
          <Link to="/admin/users" className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white text-xs font-bold rounded-xl border border-slate-200 dark:border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer">
            <Users className="w-4 h-4 text-cyan-500 dark:text-cyan-400"/>
            <span>Manage Users</span>
          </Link>
          <Link to="/admin/approvals" className="px-3.5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow flex items-center gap-1.5 transition-colors cursor-pointer">
            <FileCheck className="w-4 h-4"/>
            <span>{pendingApprovalsCount} KYC Pending</span>
          </Link>
        </div>
      </div>

      {/* Period Filter Bar */}
      <div className="bg-white dark:bg-[#1F222B] p-4 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
          <Calendar className="w-4 h-4 text-cyan-500 dark:text-cyan-400"/>
          <span>Platform Metrics Period Filter:</span>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340] text-xs font-bold w-full sm:w-auto">
          {['TODAY', 'WEEK', 'MONTH'].map((p) => (<button key={p} onClick={() => setPeriod(p)} className={`flex-1 sm:flex-initial px-5 py-2 rounded-lg transition-all capitalize cursor-pointer ${period === p
                ? 'bg-cyan-500 text-white shadow-cyan-glow font-extrabold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
              {p === 'TODAY' ? "Today" : p === 'WEEK' ? 'This Week' : 'This Month'}
            </button>))}
        </div>
      </div>

      {/* Platform KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            {period === 'TODAY' ? "Deliveries Today" : period === 'WEEK' ? "Deliveries This Week" : "Deliveries This Month"}
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">{totalDeliveries}</div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">100% System Monitored</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Platform Gross Revenue
          </div>
          <div className="text-2xl font-black text-cyan-500 dark:text-cyan-400 font-mono">{FORMAT_RUPEE(platformRevenue)}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Direct Flat Base Rates</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Active Fleet Online
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">{activeRiders}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real-time GPS Tracking</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Open Support Tickets
          </div>
          <div className="text-2xl font-black text-rose-500 font-mono">{openComplaintsCount}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Active resolution queue</div>
        </div>
      </div>

      {/* Section Navigation Tabs: Dispatches vs Registered Users */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#2E3340] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('ORDERS')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'ORDERS'
              ? 'bg-cyan-500 text-white shadow-cyan-glow'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#12141A]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Dispatches & Orders ({filteredDeliveries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('USERS')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'USERS'
              ? 'bg-cyan-500 text-white shadow-cyan-glow'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#12141A]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Registered Platform Users ({allUsers.length})</span>
        </button>
      </div>

      {/* TAB 1: Dispatches & Orders */}
      {activeTab === 'ORDERS' && (
        <div className="bg-white dark:bg-[#1F222B] rounded-2xl p-6 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-cyan-500 dark:text-cyan-400"/>
                <span>Platform Dispatches & Financial Ledger</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live audit table with instant search, status filters, and Excel download
              </p>
            </div>

            <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer shrink-0">
              <Download className="w-4 h-4"/>
              <span>Download Excel (.csv)</span>
            </button>
          </div>

          {/* Search and Status Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"/>
              <input type="text" placeholder="Search by Order ID, area, item, rider..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-[#E2E8F0] focus:outline-hidden focus:border-cyan-500"/>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {['ALL', 'IN_TRANSIT', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'PLACED'].map((status) => (<button key={status} onClick={() => setStatusFilter(status)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${statusFilter === status
                  ? 'bg-cyan-500 text-white shadow-cyan-glow font-bold'
                  : 'bg-slate-100 dark:bg-[#12141A] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#2E3340]'}`}>
                  {status.replace('_', ' ')}
                </button>))}
            </div>
          </div>

          {/* Table View */}
          {filteredDeliveries.length === 0 ? (<div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
              <p className="font-bold text-slate-700 dark:text-slate-300">No deliveries recorded in the platform yet</p>
              <p>New customer and merchant delivery orders placed across the system will show up here in real time.</p>
            </div>) : (<div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-[#E2E8F0]">
                <thead className="bg-slate-50 dark:bg-[#12141A]/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold border-y border-slate-200 dark:border-[#2E3340]">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Item & Route</th>
                    <th className="px-4 py-3">Rider</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Fare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
                  {filteredDeliveries.map((order) => (<tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-[#282C37]/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-500 dark:text-cyan-400">
                        #{order.id}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{order.itemDescription}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {order.pickupAddress?.area || order.pickupAddress?.street || 'Origin'} ➔ {order.dropAddress?.area || order.dropAddress?.street || 'Destination'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-slate-900 dark:text-white">
                          {order.agentName || 'Assigning...'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} size="sm"/>
                      </td>
                      <td className="px-4 py-3 font-medium uppercase text-[10px]">
                        {order.paymentMethod || 'COD'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {FORMAT_RUPEE(order.fare?.total || 0)}
                      </td>
                    </tr>))}
                </tbody>
              </table>
            </div>)}
        </div>
      )}

      {/* TAB 2: Registered Platform Users Directory */}
      {activeTab === 'USERS' && (
        <div className="bg-white dark:bg-[#1F222B] rounded-2xl p-6 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-500 dark:text-cyan-400"/>
                <span>Platform Users Directory ({allUsers.length})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live accounts registered across Customer, Delivery Agent, and Merchant Shop roles.
              </p>
            </div>

            <Link
              to="/admin/users"
              className="flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
            >
              <span>Manage User Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Search and Role Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"/>
              <input
                type="text"
                placeholder="Search user by name, email, phone..."
                value={userSearchTerm}
                onChange={(e) => setUserSearchTerm(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-[#E2E8F0] focus:outline-hidden focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {[
                { id: 'ALL', label: `All (${allUsers.length})` },
                { id: 'customer', label: `Customers (${allUsers.filter(u => u.role === 'customer').length})` },
                { id: 'agent', label: `Agents (${allUsers.filter(u => u.role === 'agent').length})` },
                { id: 'shop', label: `Shops (${allUsers.filter(u => u.role === 'shop').length})` }
              ].map((rf) => (
                <button
                  key={rf.id}
                  onClick={() => setUserRoleFilter(rf.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    userRoleFilter === rf.id
                      ? 'bg-cyan-500 text-white shadow-cyan-glow font-bold'
                      : 'bg-slate-100 dark:bg-[#12141A] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#2E3340]'
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>
          </div>

          {/* Users Table */}
          {filteredUsers.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
              <p className="font-bold text-slate-700 dark:text-slate-300">No users match your search criteria</p>
              <p>Registered accounts will appear here automatically.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-[#E2E8F0]">
                <thead className="bg-slate-50 dark:bg-[#12141A]/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold border-y border-slate-200 dark:border-[#2E3340]">
                  <tr>
                    <th className="px-4 py-3">User ID</th>
                    <th className="px-4 py-3">Full Name & Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Verification</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
                  {filteredUsers.map((u) => (
                    <tr key={u.id || u._id} className="hover:bg-slate-50 dark:hover:bg-[#282C37]/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-500 dark:text-cyan-400 text-[11px]">
                        {u.id || u._id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white">{u.fullName || u.username}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{u.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {u.phone ? `+91 ${u.phone}` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.role === 'customer'
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                            : u.role === 'agent'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : u.role === 'shop'
                            ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}>
                          {u.role === 'customer' && <Package className="w-3 h-3" />}
                          {u.role === 'agent' && <Bike className="w-3 h-3" />}
                          {u.role === 'shop' && <Store className="w-3 h-3" />}
                          <span>{u.role}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.isVerified || u.verificationStatus === 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending Review</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.isActive !== false
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400'
                        }`}>
                          {u.isActive !== false ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>);
};
