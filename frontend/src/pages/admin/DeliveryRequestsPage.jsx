import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Layers, Search, Bike } from 'lucide-react';
export const DeliveryRequestsPage = () => {
    const { deliveries } = useApp();
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [sourceFilter, setSourceFilter] = useState('ALL');
    const [onlyPriority, setOnlyPriority] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const filteredRequests = deliveries.filter((order) => {
        if (statusFilter !== 'ALL' && order.status !== statusFilter)
            return false;
        if (sourceFilter !== 'ALL' && order.sourceType !== sourceFilter)
            return false;
        if (onlyPriority && !order.isPriority)
            return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return ((order.id || '').toLowerCase().includes(q) ||
                (order.customerName || '').toLowerCase().includes(q) ||
                order.dropAddress?.area?.toLowerCase().includes(q) ||
                order.pickupAddress?.area?.toLowerCase().includes(q) ||
                order.itemDescription?.toLowerCase().includes(q) ||
                (order.agentName && order.agentName.toLowerCase().includes(q)));
        }
        return true;
    });
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
          <Layers className="w-4 h-4 text-cyan-500"/> Platform Logistics Master Ledger
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Delivery Requests Management
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Complete filterable view of all customer parcel and merchant dispatches city-wide.
        </p>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400"/>
            <input type="text" placeholder="Search by ID, name, area..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
          </div>

          {/* Status Filter */}
          <div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
              <option value="ALL" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">All Statuses (Any)</option>
              <option value="PLACED" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Placed / Pending Acceptance</option>
              <option value="ACCEPTED" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Accepted by Rider</option>
              <option value="PICKED_UP" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Picked Up</option>
              <option value="IN_TRANSIT" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">In Transit</option>
              <option value="DELIVERED" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Delivered</option>
              <option value="CANCELLED" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Cancelled</option>
            </select>
          </div>

          {/* Source Filter */}
          <div>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
              <option value="ALL" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">All Sources (Shop & P2P)</option>
              <option value="SHOP_PICKUP" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">🏪 Shop Dispatches</option>
              <option value="CUSTOMER_PARCEL" className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">📦 Customer Parcels</option>
            </select>
          </div>

          {/* Priority Toggle */}
          <div className="flex items-center gap-2 px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 rounded-xl text-xs font-bold text-amber-900 dark:text-amber-200">
            <input type="checkbox" id="priorityToggle" checked={onlyPriority} onChange={(e) => setOnlyPriority(e.target.checked)} className="w-4 h-4 accent-amber-500 cursor-pointer"/>
            <label htmlFor="priorityToggle" className="cursor-pointer">
              ⚡ Priority Orders Only
            </label>
          </div>
        </div>
      </div>

      {/* Master Table */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm">
        <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-[#2E3340] mb-4">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Showing {filteredRequests.length} Delivery Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-[#2E3340] pb-3">
                <th className="pb-3">Tracking ID</th>
                <th className="pb-3">Source Tag</th>
                <th className="pb-3">Customer / Sender</th>
                <th className="pb-3">Route (Pickup ➔ Drop)</th>
                <th className="pb-3">Item Details</th>
                <th className="pb-3">Assigned Agent</th>
                <th className="pb-3">Fare (₹)</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
              {filteredRequests.map((order) => (<tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-[#282C37]/50 transition-colors">
                  <td className="py-4 font-mono font-bold text-cyan-600 dark:text-cyan-400">{order.id}</td>
                  <td className="py-4">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold px-2 py-0.5 rounded-md text-[10px] ${order.sourceType === 'SHOP_PICKUP'
                ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/40'
                : 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/40'}`}>
                        {order.sourceType === 'SHOP_PICKUP' ? 'Shop' : 'Customer'}
                      </span>
                      {order.isPriority && (<span className="bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-[10px] font-bold px-1.5 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/40">
                          ⚡
                        </span>)}
                    </div>
                  </td>
                  <td className="py-4">
                    <div className="font-bold text-slate-900 dark:text-white">{order.customerName}</div>
                    <div className="text-[11px] text-slate-400">+91 {order.customerPhone}</div>
                  </td>
                  <td className="py-4">
                    <div className="font-bold text-slate-800 dark:text-slate-200">
                      {order.pickupAddress?.area || order.pickupAddress?.street || 'Origin'} ➔ {order.dropAddress?.area || order.dropAddress?.street || 'Destination'}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate max-w-xs">{order.dropAddress?.street || ''}</div>
                  </td>
                  <td className="py-4 max-w-xs truncate font-medium text-slate-700 dark:text-slate-300">
                    {order.itemDescription || 'Delivery Package'}
                  </td>
                  <td className="py-4">
                    {order.agentName ? (<div className="flex items-center gap-1 text-slate-800 dark:text-slate-200 font-semibold">
                        <Bike className="w-3.5 h-3.5 text-cyan-500"/>
                        <span>{order.agentName}</span>
                      </div>) : (<span className="text-amber-600 dark:text-amber-400 italic">Unassigned</span>)}
                  </td>
                  <td className="py-4 font-mono font-bold text-slate-900 dark:text-white">
                    {FORMAT_RUPEE(order.fare?.total || 0)}
                    <span className="text-[10px] text-slate-400 block font-normal uppercase">{order.paymentMethod || 'COD'}</span>
                  </td>
                  <td className="py-4">
                    <StatusBadge status={order.status} size="sm"/>
                  </td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </div>
    </div>);
};
