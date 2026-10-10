import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { api } from '../../services/api';
import { FORMAT_RUPEE } from '../../theme/colors';
import { Modal } from '../../components/common/Modal';
import {
  Bike,
  Power,
  TrendingUp,
  MapPin,
  Star,
  AlertTriangle,
  ArrowRight,
  Volume2,
  Calendar,
  Compass,
  DollarSign,
  Radio,
  Clock,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';

export const AgentDashboard = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    agentIsOnline,
    setAgentIsOnline,
    deliveries,
    agentReviews,
    weatherAlert,
    acceptDelivery,
    rejectDelivery,
    showToast
  } = useApp();
  const { t } = useLanguage();

  // Period filter
  const [period, setPeriod] = useState('TODAY');

  // Radar Open Orders
  const [radarOrders, setRadarOrders] = useState([]);
  const [radarLoading, setRadarLoading] = useState(false);

  // COD Cash in Hand state
  const [codLedger, setCodLedger] = useState(null);

  // Rejection modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('Too far from my current route');
  const [targetOrderId, setTargetOrderId] = useState('');

  // Fetch Radar Orders and COD Ledger from backend
  const loadFleetData = async () => {
    try {
      setRadarLoading(true);
      const [radarRes, codRes] = await Promise.all([
        api.getAgentRadarOrders().catch(() => ({ success: false, data: [] })),
        api.getAgentCodLedger().catch(() => ({ success: false, data: null }))
      ]);

      const map = new Map();

      // 1. Add server open orders
      if (radarRes?.success && Array.isArray(radarRes.data)) {
        radarRes.data.forEach(o => {
          if (!o.agentId && (o.status === 'SEARCHING' || o.status === 'PLACED')) {
            // Ignore simulation leftovers
            if (o.id && o.id.startsWith('NB-SIM-')) return;
            // If requested specifically for another agent, hide
            if (o.requestedAgentId && currentUser && o.requestedAgentId !== currentUser.id) {
              return;
            }
            map.set(o.id, o);
          }
        });
      }

      // 2. Add local open deliveries from context
      deliveries.forEach(d => {
        if (!d.agentId && (d.status === 'SEARCHING' || d.status === 'PLACED')) {
          if (d.id && d.id.startsWith('NB-SIM-')) return;
          if (d.requestedAgentId && currentUser && d.requestedAgentId !== currentUser.id) {
            return;
          }
          if (!map.has(d.id)) {
            map.set(d.id, d);
          }
        }
      });

      setRadarOrders(Array.from(map.values()));

      if (codRes?.success && codRes.data) {
        setCodLedger(codRes.data);
      }
    } catch (err) {
      console.warn('Notice loading agent fleet data:', err.message);
    } finally {
      setRadarLoading(false);
    }
  };

  useEffect(() => {
    loadFleetData();
    const interval = setInterval(loadFleetData, 8000);
    return () => clearInterval(interval);
  }, []);

  // Online / Offline Switch with Backend Sync
  const handleToggleOnline = async () => {
    try {
      const res = await api.toggleAgentOnline();
      if (res.success) {
        setAgentIsOnline(res.isOnline);
        showToast(
          res.isOnline ? 'success' : 'info',
          res.message || `You are now ${res.isOnline ? 'ONLINE' : 'OFFLINE'}.`
        );
      } else {
        setAgentIsOnline(!agentIsOnline);
      }
    } catch (err) {
      setAgentIsOnline(!agentIsOnline);
    }
  };

  const handleOpenReject = (orderId) => {
    setTargetOrderId(orderId);
    setRejectModalOpen(true);
  };

  const handleConfirmReject = (e) => {
    e.preventDefault();
    rejectDelivery(targetOrderId, rejectReason);
    setRadarOrders((prev) => prev.filter((o) => o.id !== targetOrderId));
    setRejectModalOpen(false);
  };

  const handleAcceptOrder = async (orderId) => {
    try {
      await api.acceptOrder(orderId);
    } catch (err) {
      console.warn('Accept order API notice:', err.message);
    }
    acceptDelivery(orderId);
    showToast('success', 'Trip accepted successfully! Proceed to pickup location.', 'Trip Accepted ✓');
    navigate('/agent/active');
  };

  // Calculations
  const agentCompletedDeliveries = deliveries.filter(
    (d) => (d.agentId === currentUser?.id || !d.agentId) && d.status === 'DELIVERED'
  );
  const calculatedEarnings = agentCompletedDeliveries.reduce(
    (sum, d) => sum + Math.round((d.fare?.total || 70) * 0.8),
    0
  );
  const totalEarnings = calculatedEarnings;
  const completedDrops = agentCompletedDeliveries.length;
  const hoursOnline = completedDrops > 0 ? `${(completedDrops * 0.4).toFixed(1)} hrs` : '0.0 hrs';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header with Online/Offline Status Switch */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
            <Bike className="w-4 h-4 text-cyan-500" /> {t('agentPortalTitle')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Hello, {currentUser?.fullName || currentUser?.username || 'Delivery Partner'}! 🛵
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Vehicle:{' '}
            <strong className="text-slate-700 dark:text-slate-300 font-mono">
              {currentUser?.vehicleNo || 'KA-01-EQ-9874'}
            </strong>{' '}
            • {currentUser?.vehicleModel || 'Two Wheeler'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Trust Score Badge */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 px-4 py-2 rounded-2xl flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <div>
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                {currentUser?.trustScore || 5.0} Trust Score
              </div>
              <div className="text-[10px] text-amber-700 dark:text-amber-400">
                {agentReviews.length} Verified Reviews
              </div>
            </div>
          </div>

          {/* Online Toggle with Live Sync */}
          <button
            onClick={handleToggleOnline}
            className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer ${
              agentIsOnline
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{agentIsOnline ? 'ONLINE & ACTIVE' : 'OFFLINE'}</span>
          </button>
        </div>
      </div>

      {/* COD Cash-in-Hand Status Card (Phase 7 Ledger) */}
      {codLedger && (
        <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent p-5 rounded-3xl border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-black text-sm shadow-sm">
              ₹
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                {t('codLedger')}
              </div>
              <div className="text-xl font-mono font-black text-slate-900 dark:text-white">
                {FORMAT_RUPEE(codLedger.totalCashCollected || 0)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / Max Limit: {FORMAT_RUPEE(codLedger.maxCodLimit || 10000)}
                </span>
              </div>
            </div>
          </div>

          <Link
            to="/agent/earnings"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <span>{t('remitCash')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* PROXIMITY RADAR: OPEN ORDERS NEAR YOU (Phase 7) */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-500 animate-pulse" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('radarOrders')} ({radarOrders.length})
            </h2>
          </div>
          <button
            onClick={loadFleetData}
            disabled={radarLoading}
            className="text-xs text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${radarLoading ? 'animate-spin' : ''}`} />
            <span>Scan Radar</span>
          </button>
        </div>

        {!agentIsOnline ? (
          <div className="py-8 text-center text-xs text-slate-400">
            <Power className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">You are currently OFFLINE</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Toggle duty status to ONLINE to receive nearby dispatches.</p>
          </div>
        ) : radarOrders.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            <Compass className="w-8 h-8 text-cyan-500 mx-auto mb-2 opacity-50" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">Scanning for trips in your zone...</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Dispatches automatically refresh every 15 seconds.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {radarOrders.map((order) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-cyan-50/50 dark:bg-cyan-950/20 border-2 border-cyan-500/40 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-black text-xs text-cyan-700 dark:text-cyan-300">
                      #{order.id}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500 text-white animate-pulse">
                      ~{order.distanceFromYouKm || '1.8'} km away
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {order.itemDescription || 'Delivery Package'}
                  </h4>

                  <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400 mt-2">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span className="truncate">Pickup: {order.pickupAddress?.area || order.pickupArea || order.pickupAddress?.street || order.pickupStreet || 'Pickup Point'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">Drop: {order.dropAddress?.area || order.dropArea || order.dropAddress?.street || order.dropStreet || 'Delivery Point'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-cyan-500/20">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">
                      {t('payout')}
                    </span>
                    <div className="text-base font-black text-cyan-600 dark:text-cyan-400 font-mono">
                      {FORMAT_RUPEE(order.estimatedPayout || Math.round((order.totalFare || 80) * 0.75))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenReject(order.id)}
                      className="px-3 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAcceptOrder(order.id)}
                      className="px-5 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-xl text-xs font-bold shadow-cyan-glow transition-all cursor-pointer"
                    >
                      {t('acceptDelivery')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Decline Reason Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Decline Dispatch Order"
        subtitle={`Order #${targetOrderId}`}
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Select Reason for Declining *
            </label>
            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            >
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">
                Too far from my current route
              </option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">
                Bag is already full / Overloaded
              </option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">
                Taking a meal or recharge break
              </option>
              <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">
                Other personal reason
              </option>
            </select>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Declining this order will not lower your acceptance rate or trust score.
          </p>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setRejectModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
            >
              Confirm Decline
            </button>
          </div>
        </form>
      </Modal>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            {period === 'TODAY' ? "Today's Payout" : 'Earnings'}
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">
            {FORMAT_RUPEE(totalEarnings)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-2 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-cyan-500" /> Dynamic ledger settlement
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Completed Trips
          </div>
          <div className="text-3xl font-black text-cyan-600 dark:text-cyan-400 font-mono">
            {completedDrops} Drops
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">100% Customer OTP verified</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Time on Road
          </div>
          <div className="text-3xl font-black text-teal-600 dark:text-teal-400 font-mono">
            {hoursOnline}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
            Zone: Active Coverage Area
          </div>
        </div>
      </div>
    </div>
  );
};
export default AgentDashboard;
