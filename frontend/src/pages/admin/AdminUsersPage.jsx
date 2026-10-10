import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { Modal } from '../../components/common/Modal';
import { Users, Search, ShieldAlert, Bike, Store, Package, Shield, Phone, Mail, Trash2, CheckCircle2, Info, RefreshCw } from 'lucide-react';
import { RealContactActions } from '../../components/common/RealContactActions';
export const AdminUsersPage = () => {
    const { registeredUsers, showToast } = useApp();
    const [serverUsers, setServerUsers] = useState(null);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    // Selected User Modal State
    const [selectedUser, setSelectedUser] = useState(null);
    const [deleteConfirmUser, setDeleteConfirmUser] = useState(null);

    const loadUsers = async () => {
        setLoadingUsers(true);
        try {
            const res = await api.getAdminUsers();
            if (res && res.success && Array.isArray(res.data)) {
                setServerUsers(res.data);
            }
        } catch (err) {
            console.warn('Could not fetch server users, using local fallback:', err);
        } finally {
            setLoadingUsers(false);
        }
    };

    React.useEffect(() => {
        loadUsers();
    }, []);

    // Use live MongoDB users, falling back to local registry
    const allUsers = React.useMemo(() => {
        if (serverUsers && Array.isArray(serverUsers) && serverUsers.length > 0) {
            return serverUsers;
        }
        return Object.values(registeredUsers);
    }, [serverUsers, registeredUsers]);

    // Filter Users
    const filteredUsers = allUsers.filter((u) => {
        // Role filter
        if (roleFilter !== 'ALL') {
            if (roleFilter === 'customer') {
                if (u.role === 'admin') return false;
                if (u.role !== 'customer' && !u.roles?.includes('customer')) return false;
            } else if (roleFilter === 'agent') {
                if (u.role !== 'agent' && !u.roles?.includes('agent')) return false;
            } else if (roleFilter === 'shop') {
                if (u.role !== 'shop' && !u.roles?.includes('shop')) return false;
            } else if (u.role !== roleFilter) {
                return false;
            }
        }
        // Status filter
        if (statusFilter === 'VERIFIED' && !u.isVerified)
            return false;
        if (statusFilter === 'PENDING' && u.isVerified)
            return false;
        // Search query
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            const matchName = u.fullName?.toLowerCase().includes(q);
            const matchUsername = u.username?.toLowerCase().includes(q);
            const matchPhone = u.phone?.includes(q);
            const matchEmail = u.email?.toLowerCase().includes(q);
            const matchVehicle = u.vehicleNo?.toLowerCase().includes(q);
            const matchShop = u.shopName?.toLowerCase().includes(q);
            return matchName || matchUsername || matchPhone || matchEmail || matchVehicle || matchShop;
        }
        return true;
    });
    // Calculate Aggregates
    const totalCount = allUsers.length;
    const customerCount = allUsers.filter((u) => u.role !== 'admin' && (u.role === 'customer' || u.roles?.includes('customer'))).length;
    const agentCount = allUsers.filter((u) => u.role === 'agent' || u.roles?.includes('agent')).length;
    const shopCount = allUsers.filter((u) => u.role === 'shop' || u.roles?.includes('shop')).length;
    const pendingCount = allUsers.filter((u) => !u.isVerified && (u.role === 'agent' || u.role === 'shop')).length;
    // Toggle Verification Action (Without overwriting logged-in Admin session!)
    const handleToggleVerification = async (user, targetApprovedState) => {
        const newStatus = targetApprovedState !== undefined ? targetApprovedState : !user.isVerified;
        try {
            // 1. Update in local serverUsers list
            setServerUsers((prev) => prev ? prev.map((u) => u.id === user.id ? { ...u, isVerified: newStatus, verificationStatus: newStatus ? 'APPROVED' : 'REJECTED' } : u) : null);
            // 2. Update in registeredUsers dictionary in localStorage
            const saved = localStorage.getItem('nearby_registered_users');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed[user.id]) {
                    parsed[user.id].isVerified = newStatus;
                    parsed[user.id].verificationStatus = newStatus ? 'APPROVED' : 'REJECTED';
                    localStorage.setItem('nearby_registered_users', JSON.stringify(parsed));
                }
            }
            // 3. Call backend verification API
            try {
                await api.toggleUserVerification(user.id, newStatus);
            } catch (backendErr) {
                console.warn('Backend verification call notice:', backendErr);
            }
            showToast('success', `User ${user.fullName || user.username} is now ${newStatus ? 'VERIFIED ✓' : 'UNVERIFIED ⏳'}.`, 'Account Status Updated');
            setSelectedUser(null);
            await loadUsers();
        }
        catch {
            showToast('error', 'Failed to update user status.', 'Update Error');
        }
    };
    // Delete User Action
    const handleDeleteUser = async (user) => {
        if (user.id === 'USR-ADMIN-001' || user.role === 'admin') {
            showToast('error', 'Cannot delete platform master admin account.', 'Protected Account');
            setDeleteConfirmUser(null);
            return;
        }
        try {
            // Call backend delete
            try {
                await api.deleteAdminUser(user.id);
            } catch (delErr) {
                console.warn('Server delete error:', delErr);
            }

            const saved = localStorage.getItem('nearby_registered_users');
            if (saved) {
                const parsed = JSON.parse(saved);
                delete parsed[user.id];
                localStorage.setItem('nearby_registered_users', JSON.stringify(parsed));
            }
            showToast('info', `User account ${user.fullName || user.username} removed from the registry.`, 'User Deleted');
            setDeleteConfirmUser(null);
            await loadUsers();
        }
        catch {
            showToast('error', 'Failed to delete user.', 'Error');
        }
    };
    const getRoleBadge = (role) => {
        switch (role) {
            case 'customer':
                return (<span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/40 flex items-center gap-1.5 w-fit">
            <Package className="w-3 h-3 text-cyan-500"/>
            <span>Customer</span>
          </span>);
            case 'agent':
                return (<span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 flex items-center gap-1.5 w-fit">
            <Bike className="w-3 h-3 text-emerald-500"/>
            <span>Delivery Agent</span>
          </span>);
            case 'shop':
                return (<span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 flex items-center gap-1.5 w-fit">
            <Store className="w-3 h-3 text-purple-500"/>
            <span>Shop Merchant</span>
          </span>);
            case 'admin':
                return (<span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40 flex items-center gap-1.5 w-fit">
            <Shield className="w-3 h-3 text-amber-500"/>
            <span>Platform Admin</span>
          </span>);
        }
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 text-white p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-700/50">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider mb-1">
            <Users className="w-4 h-4"/> Platform Directory & Access Governance
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            User Management Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Audit, verify, and govern all registered accounts across Customers, Delivery Partners, and Shop Merchants.
          </p>
        </div>

        {/* Stats Pill Badges */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="px-4 py-2.5 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-center">
            <div className="text-lg font-black text-white">{totalCount}</div>
            <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Total Users</div>
          </div>
          <div className="px-4 py-2.5 bg-emerald-500/20 backdrop-blur-md rounded-2xl border border-emerald-500/30 text-center">
            <div className="text-lg font-black text-emerald-400">{agentCount}</div>
            <div className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Drivers</div>
          </div>
          <div className="px-4 py-2.5 bg-purple-500/20 backdrop-blur-md rounded-2xl border border-purple-500/30 text-center">
            <div className="text-lg font-black text-purple-400">{shopCount}</div>
            <div className="text-[10px] font-bold text-purple-300 uppercase tracking-wider">Merchants</div>
          </div>
          {pendingCount > 0 && (<div className="px-4 py-2.5 bg-amber-500/20 backdrop-blur-md rounded-2xl border border-amber-500/40 text-center animate-pulse">
              <div className="text-lg font-black text-amber-300">{pendingCount}</div>
              <div className="text-[10px] font-bold text-amber-200 uppercase tracking-wider">Pending KYC</div>
            </div>)}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#1F222B] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-[#2E3340] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"/>
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by name, username, mobile number, email, vehicle, or shop..." className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500 transition-colors"/>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Role Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340] text-xs font-bold">
            {['ALL', 'customer', 'agent', 'shop', 'admin'].map((r) => (<button key={r} onClick={() => setRoleFilter(r)} className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer capitalize ${roleFilter === r
                ? 'bg-cyan-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
                {r === 'ALL' ? 'All Roles' : r}
              </button>))}
          </div>

          {/* Status Tabs */}
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 bg-slate-100 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-hidden focus:border-cyan-500">
            <option value="ALL">All Verification</option>
            <option value="VERIFIED">Verified Accounts</option>
            <option value="PENDING">Pending KYC Approval</option>
          </select>

          {/* Sync DB Button */}
          <button
            onClick={loadUsers}
            disabled={loadingUsers}
            title="Refresh Users from MongoDB Atlas"
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-[#12141A] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] rounded-xl text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${loadingUsers ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sync DB</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm overflow-hidden">
        {filteredUsers.length === 0 ? (<div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#12141A] text-slate-400 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6"/>
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">No Users Found</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              No registered user records match your current filter or search criteria.
            </p>
          </div>) : (<div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-[#12141A] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-[#2E3340]">
                <tr>
                  <th className="py-3.5 px-6">User / Account</th>
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6">Contact Details</th>
                  <th className="py-3.5 px-6">KYC Status</th>
                  <th className="py-3.5 px-6">Attributes</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
                {filteredUsers.map((u) => (<tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-[#1A1D24] transition-colors">
                    {/* User Identity */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username || 'user'}`} alt={u.fullName} className="w-10 h-10 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-slate-700 shrink-0"/>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white text-xs">
                            {u.fullName || 'User'}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            @{u.username} • <span className="text-slate-400">{u.id}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-4 px-6">{getRoleBadge(u.role)}</td>

                    {/* Contact with Real Call, WhatsApp, SMS, Email */}
                    <td className="py-4 px-6 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-mono text-slate-800 dark:text-slate-200 font-semibold">
                        <Phone className="w-3 h-3 text-cyan-500 shrink-0"/>
                        <span>{u.phone ? `+91 ${u.phone}` : 'No phone linked'}</span>
                      </div>
                      {u.email && (<div className="flex items-center gap-1.5 text-slate-400 text-[11px] truncate max-w-[180px]">
                          <Mail className="w-3 h-3 shrink-0"/>
                          <span>{u.email}</span>
                        </div>)}
                      <RealContactActions phone={u.phone} email={u.email} name={u.fullName}/>
                    </td>

                    {/* Verification Status */}
                    <td className="py-4 px-6">
                      {(u.isVerified || u.verificationStatus === 'APPROVED') ? (<span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 flex items-center gap-1 w-fit">
                          <CheckCircle2 className="w-3 h-3"/> Verified ✓
                        </span>) : (<span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 flex items-center gap-1 w-fit animate-pulse">
                          <ShieldAlert className="w-3 h-3"/> Pending Review ⏳
                        </span>)}
                    </td>

                    {/* Specific Partner Attributes */}
                    <td className="py-4 px-6 text-[11px]">
                      {u.role === 'agent' && (<div className="space-y-0.5">
                          <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            🏍 {u.vehicleNo || 'Vehicle Pending'}
                          </div>
                          <div className="text-slate-400">★ {u.trustScore || 4.9} Rating</div>
                        </div>)}
                      {u.role === 'shop' && (<div className="space-y-0.5">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            🏪 {u.shopName || 'Shop Name'}
                          </div>
                          <div className="font-mono text-slate-400 text-[10px]">
                            {u.gstin ? `GST: ${u.gstin}` : 'Category: Essentials'}
                          </div>
                        </div>)}
                      {u.role === 'customer' && (<div className="text-slate-400 font-medium">Verified Consumer Profile</div>)}
                      {u.role === 'admin' && (<div className="text-amber-500 font-bold text-[10px] uppercase">Superuser Ops</div>)}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Review & Approve Button (Opens applicant's filled details) */}
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              (u.isVerified || u.verificationStatus === 'APPROVED')
                                ? 'border-emerald-300 dark:border-emerald-700/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                                : 'border-amber-300 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                            }`}
                            title="Click to view submitted details and verify"
                          >
                            {(u.isVerified || u.verificationStatus === 'APPROVED') ? 'Verified ✓' : 'Approve'}
                          </button>
                        )}

                        {/* View Dossier Modal Button */}
                        <button type="button" onClick={() => setSelectedUser(u)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#12141A] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer" title="View complete user dossier">
                          <Info className="w-4 h-4"/>
                        </button>

                        {/* Delete User */}
                        {u.role !== 'admin' && (<button type="button" onClick={() => setDeleteConfirmUser(u)} className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 transition-colors cursor-pointer" title="Delete user account">
                            <Trash2 className="w-4 h-4"/>
                          </button>)}
                      </div>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </div>

      {/* User Dossier Modal - Full Submitted Registration & KYC Details */}
      {selectedUser && (<Modal isOpen={!!selectedUser} onClose={() => setSelectedUser(null)} title={`Application Details: ${selectedUser.fullName}`}>
          <div className="space-y-6 text-xs text-slate-700 dark:text-slate-300">
            {/* Header Identity */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
              <img src={selectedUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedUser.username}`} alt={selectedUser.fullName} className="w-14 h-14 rounded-2xl object-cover ring-2 ring-cyan-500"/>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {selectedUser.fullName}
                  </h3>
                  {getRoleBadge(selectedUser.role)}
                </div>
                <div className="text-slate-400 font-mono mt-0.5">
                  ID: {selectedUser.id} • Username: @{selectedUser.username}
                </div>
              </div>
            </div>

            {/* Field Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Mobile Phone</div>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                  {selectedUser.phone ? `+91 ${selectedUser.phone}` : 'Not provided'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Email Address</div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  {selectedUser.email || 'Optional / Unspecified'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Verification Status</div>
                <div className="font-bold mt-1">
                  {selectedUser.isVerified ? (<span className="text-emerald-500 font-bold">Approved & Active ✓</span>) : (<span className="text-amber-500 font-bold">Awaiting Admin Verification ⏳</span>)}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Trust Rating</div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  ★ {selectedUser.trustScore || 5.0} / 5.0
                </div>
              </div>

              {selectedUser.vehicleNo && (<div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Vehicle Registration</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                    {selectedUser.vehicleNo} {selectedUser.vehicleModel ? `(${selectedUser.vehicleModel})` : ''}
                  </div>
                </div>)}

              {selectedUser.dlNumber && (<div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Driving License Number</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                    {selectedUser.dlNumber}
                  </div>
                </div>)}

              {selectedUser.emergencyContact && (<div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Emergency Contact</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                    +91 {selectedUser.emergencyContact}
                  </div>
                </div>)}

              {selectedUser.shopName && (<div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Merchant Store Name</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-1">
                    {selectedUser.shopName}
                  </div>
                </div>)}

              {selectedUser.gstin && (<div className="p-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Registered GSTIN</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                    {selectedUser.gstin}
                  </div>
                </div>)}
            </div>

            {/* Submitted KYC Documents */}
            {(selectedUser.dlDocument || selectedUser.idDocument) && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-3">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Submitted KYC Documents</div>
                <div className="flex flex-wrap gap-3">
                  {selectedUser.dlDocument && (
                    <a
                      href={selectedUser.dlDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 font-semibold hover:bg-cyan-100 transition-colors"
                    >
                      📄 Driving License Proof (Click to View)
                    </a>
                  )}
                  {selectedUser.idDocument && (
                    <a
                      href={selectedUser.idDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-semibold hover:bg-purple-100 transition-colors"
                    >
                      🪪 Government ID Proof (Click to View)
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-[#2E3340]">
              <button type="button" onClick={() => setSelectedUser(null)} className="px-4 py-2 bg-slate-100 dark:bg-[#12141A] hover:bg-slate-200 dark:hover:bg-[#282C37] rounded-xl font-bold text-xs cursor-pointer">
                Close
              </button>

              {selectedUser.role !== 'admin' && !selectedUser.isVerified && (
                <>
                  <button
                    type="button"
                    onClick={() => handleToggleVerification(selectedUser, false)}
                    className="px-4 py-2 rounded-xl font-bold text-xs text-white bg-rose-600 hover:bg-rose-700 shadow-xs cursor-pointer"
                  >
                    Reject Application
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVerification(selectedUser, true)}
                    className="px-4 py-2 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs cursor-pointer"
                  >
                    ✓ Approve & Verify Partner
                  </button>
                </>
              )}

              {selectedUser.role !== 'admin' && selectedUser.isVerified && (
                <button
                  type="button"
                  onClick={() => handleToggleVerification(selectedUser, false)}
                  className="px-4 py-2 rounded-xl font-bold text-xs text-white bg-amber-600 hover:bg-amber-700 shadow-xs cursor-pointer"
                >
                  Revoke Verification
                </button>
              )}
            </div>
          </div>
        </Modal>)}

      {/* Delete Confirmation Modal */}
      {deleteConfirmUser && (<Modal isOpen={!!deleteConfirmUser} onClose={() => setDeleteConfirmUser(null)} title="Confirm Account Deletion">
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              Are you sure you want to delete user account <strong>{deleteConfirmUser.fullName}</strong> (@{deleteConfirmUser.username})? This action will remove this user's records from the database.
            </p>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-[#2E3340]">
              <button type="button" onClick={() => setDeleteConfirmUser(null)} className="px-4 py-2 bg-slate-100 dark:bg-[#12141A] rounded-xl font-bold cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={() => handleDeleteUser(deleteConfirmUser)} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold cursor-pointer shadow-xs">
                Confirm Delete Account
              </button>
            </div>
          </div>
        </Modal>)}
    </div>);
};
