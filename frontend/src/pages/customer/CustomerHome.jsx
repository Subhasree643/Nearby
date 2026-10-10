import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { RecentlyAccessedBar } from '../../components/common/RecentlyAccessedBar';
import { FeedbackModal } from '../../components/common/FeedbackModal';
import { Send, Package, Compass, ArrowRight, MapPin, CreditCard, RotateCcw, CheckCircle2, Bike, Layers, Star, Plus } from 'lucide-react';
export const CustomerHome = () => {
    const { currentUser, deliveries, khataAccounts } = useApp();
    const navigate = useNavigate();
    const [period, setPeriod] = useState('TODAY');
    const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
    const [selectedFeedbackOrder, setSelectedFeedbackOrder] = useState(undefined);
    // Find active delivery if any
    const activeDelivery = deliveries.find((d) => d.status === 'ACCEPTED' || d.status === 'PICKED_UP' || d.status === 'IN_TRANSIT' || d.status === 'PLACED');
    // Dynamic calculations based on user's deliveries
    const deliveriesCount = deliveries.length;
    const totalSpent = deliveries.reduce((acc, d) => acc + (d.fare?.total || 0), 0);
    // Recent delivered orders
    const recentOrders = deliveries.slice(0, 4);
    // Khata total outstanding
    const totalKhataBalance = khataAccounts.reduce((acc, k) => acc + k.outstandingBalance, 0);
    const openFeedback = (orderId) => {
        setSelectedFeedbackOrder(orderId);
        setFeedbackModalOpen(true);
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-500 dark:text-cyan-400 uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping"/>
            Hyperlocal Delivery • Live Fleet Network
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Namaste, {currentUser?.fullName?.split(' ')[0] || currentUser?.username || 'Customer'}! 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#E2E8F0] mt-1">
            Need something picked up or delivered? Nearby verified riders are active in your locality.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/customer/errands" className="inline-flex items-center gap-2 bg-slate-50 hover:bg-slate-100 dark:bg-[#12141A] dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 font-semibold px-4 py-3 rounded-xl border border-slate-200 dark:border-[#2E3340] shadow-xs text-xs transition-all">
            <Layers className="w-4 h-4 text-cyan-500 dark:text-cyan-400"/>
            <span>Multi-Stop Errand Chain</span>
          </Link>
          <Link to="/customer/send" className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold px-5 py-3 rounded-xl shadow-cyan-glow transition-all transform hover:-translate-y-0.5 text-xs">
            <Plus className="w-4 h-4 stroke-[3]"/>
            <span>Send a Parcel</span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5"/>
          </Link>
        </div>
      </div>

      {/* Recently Accessed Bar */}
      <RecentlyAccessedBar />

      {/* Activity Stats for chosen period */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Active & Past Deliveries
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">{deliveriesCount} Parcels</div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5"/> Direct intra-city network
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Total Logistics Spent
          </div>
          <div className="text-3xl font-black text-cyan-500 dark:text-cyan-400 font-mono">{FORMAT_RUPEE(totalSpent)}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">Zero merchant surcharge</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Digital Khata Dues
          </div>
          <div className="text-3xl font-black text-teal-600 dark:text-teal-400 font-mono">{FORMAT_RUPEE(totalKhataBalance)}</div>
          <div className="text-xs text-teal-600 dark:text-teal-400 font-semibold mt-2">Across {khataAccounts.length} partner stores</div>
        </div>
      </div>

      {/* Active Delivery Live Banner (if any) */}
      {activeDelivery && (<div className="relative overflow-hidden bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white rounded-2xl p-6 sm:p-7 shadow-sm border border-slate-200 dark:border-[#2E3340]">
          <div className="absolute right-0 top-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"/>
          
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-cyan-500 text-white shadow-cyan-glow animate-pulse">
                  ● Live Delivery in Progress
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">#{activeDelivery.id}</span>
                {activeDelivery.isPriority && (<span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30">
                    ⚡ Priority
                  </span>)}
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                {activeDelivery.itemDescription}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-[#E2E8F0] pt-1">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400"/>
                  <strong>From:</strong> {activeDelivery.pickupAddress?.area || activeDelivery.pickupAddress?.street || 'Origin'}
                </span>
                <span>➔</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500"/>
                  <strong>To:</strong> {activeDelivery.dropAddress?.area || activeDelivery.dropAddress?.street || 'Destination'}
                </span>
                {activeDelivery.agentName && (<span className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#12141A] px-2.5 py-1 rounded-full border border-slate-200 dark:border-[#2E3340]">
                    <Bike className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400"/>
                    Rider: {activeDelivery.agentName}
                  </span>)}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right hidden sm:block">
                <div className="text-xs text-slate-500 dark:text-slate-400">Delivery OTP</div>
                <div className="text-xl font-black text-cyan-500 dark:text-cyan-400 font-mono tracking-wider">{activeDelivery.deliveryOtp}</div>
              </div>

              <Link to="/customer/tracking" className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold px-5 py-3 rounded-xl shadow-cyan-glow text-xs transition-colors cursor-pointer">
                <Compass className="w-4 h-4 text-white stroke-[2.5]"/>
                <span>Track Live Map</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]"/>
              </Link>
            </div>
          </div>
        </div>)}

      {/* Quick Action Cards Grid (4 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Send Parcel */}
        <Link to="/customer/send" className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-cyan-500/50 transition-all group hover:-translate-y-1">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 dark:bg-[#12141A] border border-cyan-500/20 dark:border-[#2E3340] text-cyan-500 dark:text-cyan-400 flex items-center justify-center mb-3 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
            <Send className="w-5 h-5"/>
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
            Send a Parcel
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Dispatch documents, keys, chargers, clothes, or gifts across town.
          </p>
          <div className="mt-3 flex items-center text-xs font-bold text-cyan-500 dark:text-cyan-400 group-hover:underline">
            Book pickup now <ArrowRight className="w-3.5 h-3.5 ml-1"/>
          </div>
        </Link>

        {/* Card 2: Multi-Stop Errand Chain */}
        <Link to="/customer/errands" className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-cyan-500/50 transition-all group hover:-translate-y-1">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 dark:bg-[#12141A] border border-cyan-500/20 dark:border-[#2E3340] text-cyan-500 dark:text-cyan-400 flex items-center justify-center mb-3 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
            <Layers className="w-5 h-5"/>
          </div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
              Errand Chain
            </h3>
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
              Save 50%
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Single rider visits Kirana + Chemist + Laundry along an optimal route.
          </p>
          <div className="mt-3 flex items-center text-xs font-bold text-cyan-500 dark:text-cyan-400 group-hover:underline">
            Build errand route <ArrowRight className="w-3.5 h-3.5 ml-1"/>
          </div>
        </Link>

        {/* Card 3: Return Pickup */}
        <Link to="/customer/send?direction=RECEIVE" className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-cyan-500/50 transition-all group hover:-translate-y-1">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 dark:bg-[#12141A] border border-cyan-500/20 dark:border-[#2E3340] text-cyan-500 dark:text-cyan-400 flex items-center justify-center mb-3 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
            <RotateCcw className="w-5 h-5"/>
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
            Return Pickup
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Agent collects altered clothes, repaired electronics, or returns.
          </p>
          <div className="mt-3 flex items-center text-xs font-bold text-cyan-500 dark:text-cyan-400 group-hover:underline">
            Request collection <ArrowRight className="w-3.5 h-3.5 ml-1"/>
          </div>
        </Link>

        {/* Card 4: Digital Khata */}
        <Link to="/customer/khata" className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-teal-500/50 transition-all group hover:-translate-y-1">
          <div className="w-11 h-11 rounded-xl bg-teal-500/10 dark:bg-[#12141A] border border-teal-500/20 dark:border-[#2E3340] text-teal-500 flex items-center justify-center mb-3 group-hover:bg-teal-600 group-hover:text-white transition-colors">
            <CreditCard className="w-5 h-5"/>
          </div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-teal-500 transition-colors">
              Digital Khata
            </h3>
            <span className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md">
              {khataAccounts.length} Shops
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Active credit balance: <strong className="text-teal-700 dark:text-teal-300 font-bold">{FORMAT_RUPEE(totalKhataBalance)}</strong>.
          </p>
          <div className="mt-3 flex items-center text-xs font-bold text-teal-600 dark:text-teal-400 group-hover:underline">
            View Khata ledger <ArrowRight className="w-3.5 h-3.5 ml-1"/>
          </div>
        </Link>
      </div>

      {/* Redesigned Modern Recent Deliveries Cards Grid */}
      <div className="bg-white dark:bg-[#1F222B] rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6 transition-colors">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-cyan-500 dark:text-cyan-400"/>
              <span>Recent Deliveries</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live tracking & history of recent doorstep bookings
            </p>
          </div>

          <Link to="/customer/orders" className="text-xs font-bold text-cyan-500 dark:text-cyan-400 hover:text-cyan-600 flex items-center gap-1 group">
            <span>View all orders</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform"/>
          </Link>
        </div>

        {/* Deliveries Grid or Clean Zero-State */}
        {recentOrders.length === 0 ? (<div className="bg-slate-50 dark:bg-[#12141A] rounded-2xl p-8 border border-slate-200 dark:border-[#2E3340] text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mx-auto">
              <Package className="w-6 h-6"/>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              No deliveries placed yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Send a parcel or create an errand run to start dispatching across the city in under 30 minutes.
            </p>
            <div className="pt-2">
              <Link to="/customer/send" className="inline-flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow transition-all">
                <Plus className="w-4 h-4"/>
                <span>Send First Parcel</span>
              </Link>
            </div>
          </div>) : (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentOrders.map((order) => (<div key={order.id} className="bg-slate-50 dark:bg-[#12141A] rounded-2xl p-5 border border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/50 transition-all flex flex-col justify-between group">
                <div>
                  {/* Header: Order ID + Status */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-500 dark:text-cyan-400">
                        #{order.id}
                      </span>
                      <span className="text-[10px] text-slate-400">• {order.timestamps.placed}</span>
                    </div>
                    <StatusBadge status={order.status} size="sm"/>
                  </div>

                  {/* Item description */}
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug mb-3">
                    {order.itemDescription}
                  </h3>

                  {/* Route Visualizer: From -> To */}
                  <div className="bg-white dark:bg-[#1F222B] p-3 rounded-xl border border-slate-200 dark:border-[#2E3340] space-y-2 mb-4 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-[#E2E8F0]">
                      <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0"/>
                      <span className="font-semibold text-slate-400 shrink-0">From:</span>
                      <span className="truncate font-medium">{order.pickupAddress?.area || order.pickupAddress?.street || 'Origin'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700 dark:text-[#E2E8F0]">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"/>
                      <span className="font-semibold text-slate-400 shrink-0">To:</span>
                      <span className="truncate font-medium">{order.dropAddress?.area || order.dropAddress?.street || 'Destination'}</span>
                    </div>
                  </div>
                </div>

                {/* Footer: Fare + Track Live + Rate Button */}
                <div className="pt-3 border-t border-slate-200 dark:border-[#2E3340] flex items-center justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">
                      {FORMAT_RUPEE(order.fare.total)}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {order.paymentMethod}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button onClick={() => openFeedback(order.id)} className="p-2 bg-slate-200/70 hover:bg-slate-200 dark:bg-[#282C37] dark:hover:bg-[#3D4454] text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer" title="Rate delivery">
                      <Star className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400"/>
                    </button>

                    <Link to="/customer/tracking" state={{ newOrderId: order.id }} className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold shadow-cyan-glow transition-all flex items-center gap-1.5 cursor-pointer">
                      <Compass className="w-3.5 h-3.5"/>
                      <span>Track Live</span>
                    </Link>
                  </div>
                </div>
              </div>))}
          </div>)}
      </div>

      {/* Feedback Modal */}
      <FeedbackModal isOpen={feedbackModalOpen} onClose={() => setFeedbackModalOpen(false)} orderId={selectedFeedbackOrder} targetName="Your Delivery Order" category="ORDER"/>
    </div>);
};
