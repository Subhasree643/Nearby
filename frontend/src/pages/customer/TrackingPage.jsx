import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LeafletLiveMap } from '../../components/tracking/LeafletLiveMap';
import { SmartSubstituteModal } from '../../components/delivery/SmartSubstituteModal';
import { joinOrderTracking, leaveOrderTracking, onLocationChanged, onStatusUpdated, onEtaUpdated } from '../../services/socket';
import { Bike, ShieldCheck, Copy, Check, Package, AlertTriangle, ArrowRight, Sparkles, VolumeX, Radio, Clock, AlertCircle, XCircle, MessageSquare, Phone, Mail, MessageCircle } from 'lucide-react';
import { OrderInAppChatModal } from '../../components/chat/OrderInAppChatModal';

export const TrackingPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, deliveries, showToast } = useApp();
  const { t, language } = useLanguage();
  const urlOrderId = searchParams.get('id');
  const newOrderId = location.state?.newOrderId;

  const customerDeliveries = useMemo(() => {
    if (!Array.isArray(deliveries)) return [];
    return deliveries.filter(d => 
      !currentUser || d.customerId === currentUser.id || d.customer?.id === currentUser.id || d.userId === currentUser.id
    );
  }, [deliveries, currentUser]);

  const [selectedId, setSelectedId] = useState(urlOrderId || newOrderId || customerDeliveries[0]?.id || '');

  useEffect(() => {
    if (urlOrderId && urlOrderId !== selectedId) {
      setSelectedId(urlOrderId);
    }
  }, [urlOrderId]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [copiedOtp, setCopiedOtp] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [callingAgent, setCallingAgent] = useState(false);
  const [maskedAvailable, setMaskedAvailable] = useState(true);

  const handleCallAgent = async () => {
    if (!activeOrder?.id) return;
    setCallingAgent(true);
    try {
      const res = await api.getCallAgentLink(activeOrder.id);
      if (res?.success && res.callUrl) {
        window.location.href = res.callUrl;
      } else {
        setMaskedAvailable(false);
        showToast('info', res?.message || 'Masked caller relay is not configured. Please use in-app chat.', 'In-App Chat Only');
        setChatModalOpen(true);
      }
    } catch {
      setMaskedAvailable(false);
      showToast('info', 'Direct masked calling is unavailable. Please use in-app chat.', 'In-App Chat Only');
      setChatModalOpen(true);
    } finally {
      setCallingAgent(false);
    }
  };
  const [complaintType, setComplaintType] = useState('DAMAGED_ITEM');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  // Live telemetry state
  const [liveDriverCoord, setLiveDriverCoord] = useState(null);
  const [liveEta, setLiveEta] = useState(null);
  const [lastLocationReceivedAt, setLastLocationReceivedAt] = useState(null);
  const [isLocationStale, setIsLocationStale] = useState(false);

  // 1. Resolve selected order from local state or fetch fresh from API
  useEffect(() => {
    let isMounted = true;
    const currentId = selectedId || newOrderId || customerDeliveries[0]?.id;

    if (!currentId) return;

    const localMatch = deliveries.find((d) => d.id === currentId);
    if (localMatch) {
      setActiveOrder(localMatch);
    }

    // Fetch authoritative order from server
    api.getOrderById(currentId)
      .then((res) => {
        if (isMounted && res && res.success && res.data) {
          setActiveOrder(res.data);
        }
      })
      .catch((err) => {
        console.warn('Notice fetching fresh order:', err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedId, newOrderId]);

  // 2. Real-time Socket.IO Room Subscription
  useEffect(() => {
    if (!activeOrder?.id) return;

    const orderId = activeOrder.id;
    joinOrderTracking(orderId);

    // Listen to location changes emitted only to this room
    const unsubLoc = onLocationChanged((locData) => {
      if (locData.orderId === orderId) {
        setLiveDriverCoord({ lat: locData.latitude, lng: locData.longitude });
        setLastLocationReceivedAt(Date.now());
        setIsLocationStale(false);
      }
    });

    // Listen to status machine transitions
    const unsubStatus = onStatusUpdated((statusData) => {
      if (statusData.orderId === orderId) {
        setActiveOrder((prev) => (prev ? { ...prev, ...statusData } : prev));
        showToast('info', `Order #${orderId} is now ${statusData.status}`, 'Status Updated');
      }
    });

    // Listen to dynamic ETA recalculations
    const unsubEta = onEtaUpdated((etaData) => {
      if (etaData.orderId === orderId) {
        setLiveEta(etaData);
      }
    });

    return () => {
      unsubLoc();
      unsubStatus();
      unsubEta();
      leaveOrderTracking(orderId);
    };
  }, [activeOrder?.id, showToast]);

  // 3. Stale Location Watcher (Alert if no GPS update arrives for 60s during OUT_FOR_DELIVERY)
  useEffect(() => {
    const isOutForDelivery = activeOrder?.status === 'OUT_FOR_DELIVERY' || activeOrder?.status === 'IN_TRANSIT';
    if (!isOutForDelivery) {
      setIsLocationStale(false);
      return;
    }

    const checkInterval = setInterval(() => {
      if (lastLocationReceivedAt && Date.now() - lastLocationReceivedAt > 60000) {
        setIsLocationStale(true);
      }
    }, 10000);

    return () => clearInterval(checkInterval);
  }, [activeOrder?.status, lastLocationReceivedAt]);

  // Coordinates resolution with guaranteed safe fallbacks
  const pickupCoords = useMemo(() => {
    if (activeOrder?.pickupAddress?.coords?.lat && activeOrder?.pickupAddress?.coords?.lng) {
      return activeOrder.pickupAddress.coords;
    }
    if (activeOrder?.pickupLat && activeOrder?.pickupLng) {
      return { lat: Number(activeOrder.pickupLat), lng: Number(activeOrder.pickupLng) };
    }
    return { lat: 12.9716, lng: 77.5946 };
  }, [activeOrder]);

  const dropCoords = useMemo(() => {
    if (activeOrder?.dropAddress?.coords?.lat && activeOrder?.dropAddress?.coords?.lng) {
      return activeOrder.dropAddress.coords;
    }
    if (activeOrder?.dropLat && activeOrder?.dropLng) {
      return { lat: Number(activeOrder.dropLat), lng: Number(activeOrder.dropLng) };
    }
    return { lat: 12.9352, lng: 77.6245 };
  }, [activeOrder]);

  const handleCopyOtp = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedOtp(true);
    showToast('info', `Delivery PIN ${code} copied to clipboard.`);
    setTimeout(() => setCopiedOtp(false), 2500);
  };

  const handleCancelOrder = async () => {
    if (!activeOrder?.id) return;
    setCancelling(true);
    try {
      const res = await api.cancelOrder(activeOrder.id, cancelReason || 'Cancelled by customer');
      setCancelling(false);
      setShowCancelModal(false);
      if (res && res.success) {
        setActiveOrder((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
        showToast('success', `Order #${activeOrder.id} has been cancelled.`, 'Order Cancelled');
      } else {
        showToast('error', res?.message || 'Could not cancel order.', 'Error');
      }
    } catch (err) {
      setCancelling(false);
      showToast('error', err?.message || 'Failed to cancel order.', 'Error');
    }
  };

  const handleShareTrackingLink = () => {
    const tokenOrId = activeOrder.shareToken || activeOrder.id;
    const shareUrl = `${window.location.origin}/track/${tokenOrId}`;
    navigator.clipboard.writeText(shareUrl);
    showToast('success', 'Public tracking link copied to clipboard! Share it with your friends or recipient.', 'Link Copied 📋');
  };

  const handleFileComplaint = async (e) => {
    e.preventDefault();
    if (!complaintDesc.trim()) {
      showToast('error', 'Please describe the issue encountered.');
      return;
    }
    setSubmittingComplaint(true);
    try {
      const res = await api.fileOrderComplaint(activeOrder.id, complaintType, complaintDesc.trim());
      if (res.success) {
        showToast('success', 'Complaint ticket submitted. Support is actively investigating.', 'Ticket Registered');
        setShowComplaintModal(false);
        setComplaintDesc('');
      } else {
        showToast('error', res.message || 'Failed to file complaint.');
      }
    } catch (err) {
      showToast('error', 'Error filing complaint.');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  if (!activeOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-500 flex items-center justify-center mx-auto shadow-sm">
          <Package className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {t('noActiveDeliveries')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t('noActiveDeliveriesDesc')}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/customer/send"
            className="w-full sm:w-auto px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white font-bold rounded-xl shadow-cyan-glow text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Package className="w-4 h-4" />
            <span>{t('sendParcelNow')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/customer"
            className="w-full sm:w-auto px-6 py-3 bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 font-bold rounded-xl border border-slate-200 dark:border-[#2E3340] text-xs transition-colors"
          >
            {t('returnToDashboard')}
          </Link>
        </div>
      </div>
    );
  }

  // Canonical Status Ordering
  const CANONICAL_FLOW = [
    { key: 'PLACED', label: t('orderPlaced'), desc: t('orderPlacedDesc') },
    { key: 'CONFIRMED', label: t('shopConfirmed'), desc: t('shopConfirmedDesc') },
    { key: 'AGENT_ASSIGNED', label: t('riderAssigned'), desc: t('riderAssignedDesc') },
    { key: 'PICKED_UP', label: t('packagePickedUp'), desc: t('packagePickedUpDesc') },
    { key: 'OUT_FOR_DELIVERY', label: t('outForDeliveryTimeline'), desc: t('outForDeliveryTimelineDesc') },
    { key: 'DELIVERED', label: t('deliveredTimeline'), desc: t('deliveredTimelineDesc') }
  ];

  const currentStatus = activeOrder.status;
  const isOutForDelivery = currentStatus === 'OUT_FOR_DELIVERY' || currentStatus === 'IN_TRANSIT';
  const isCancelled = currentStatus === 'CANCELLED';
  const isDelivered = currentStatus === 'DELIVERED';
  const canCancel = ['PLACED', 'CONFIRMED', 'AGENT_ASSIGNED', 'SEARCHING', 'ACCEPTED'].includes(currentStatus);

  // Dynamic ETA Minutes Calculation
  const remainingMinutes = liveEta?.remainingMinutes || activeOrder.estimatedMinutes || (
    activeOrder.estimatedDeliveryAt
      ? Math.max(1, Math.round((new Date(activeOrder.estimatedDeliveryAt) - Date.now()) / 60000))
      : 25
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Order Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t('liveDeliveryTracking')}
            </h1>
            <StatusBadge status={currentStatus} />
            {activeOrder.isPriority && (
              <span className="bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-black px-2.5 py-0.5 rounded-full uppercase border border-rose-200 dark:border-rose-900">
                ⚡ Priority SOS
              </span>
            )}
            {activeOrder.isStealthMode && (
              <span className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 uppercase border border-cyan-500/20">
                <VolumeX className="w-3 h-3" />
                Stealth
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('trackingId')}: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">#{activeOrder.id}</strong>
            {!isDelivered && !isCancelled && (
              <span> • {t('arrivingIn')} <strong className="text-cyan-600 dark:text-cyan-400 font-bold">~{remainingMinutes} {t('mins')}</strong></span>
            )}
          </p>
        </div>

        {/* Actions & Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Share Live Tracking Link Button */}
          <button
            onClick={handleShareTrackingLink}
            className="px-3 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-950/30 dark:hover:bg-cyan-900/50 text-cyan-600 dark:text-cyan-400 text-xs font-bold border border-cyan-200 dark:border-cyan-900/50 transition-colors cursor-pointer flex items-center gap-1.5"
            title="Share live tracking with anyone"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t('shareLink')}</span>
          </button>

          {/* Report Issue / File Complaint Button */}
          <button
            onClick={() => setShowComplaintModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-[#12141A] dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-[#2E3340] transition-colors cursor-pointer flex items-center gap-1.5"
            title="Report an issue or file a complaint"
          >
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('reportIssue')}</span>
          </button>

          {canCancel && (
            <button
              onClick={() => setShowCancelModal(true)}
              className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-bold border border-rose-200 dark:border-rose-900/50 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{t('cancelOrder')}</span>
            </button>
          )}

          {deliveries.length > 1 && (
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-bold text-slate-900 dark:text-white shadow-xs focus:outline-hidden focus:border-cyan-500"
            >
              {deliveries.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} - {d.itemDescription.slice(0, 20)}... ({d.status})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Stale Location Warning Banner */}
      {isLocationStale && isOutForDelivery && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
          <div className="text-xs">
            {t('staleGpsNotice')}
          </div>
        </div>
      )}

      {/* Cancelled Order Notice */}
      {isCancelled && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-800 dark:text-rose-300">
          <XCircle className="w-5 h-5 shrink-0 text-rose-500" />
          <div className="text-xs">
            <span className="font-bold">{t('cancelledOrderNotice')}</span>
            {activeOrder.cancellationReason && ` ${t('reason')}: ${activeOrder.cancellationReason}`}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (7 cols): Map or Stage Progress Visualizer */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm overflow-hidden transition-colors">
            {/* Phase 3.5: Show live map ONLY during OUT_FOR_DELIVERY */}
            {isOutForDelivery ? (
              <LeafletLiveMap
                orderId={activeOrder.id}
                pickupArea={activeOrder.pickupArea || activeOrder.pickupAddress?.area || 'Indiranagar'}
                dropArea={activeOrder.dropArea || activeOrder.dropAddress?.area || 'Koramangala'}
                pickupCoords={pickupCoords}
                dropCoords={dropCoords}
                status={currentStatus}
                driverName={activeOrder.agentName}
                driverVehicle={activeOrder.agentVehicle}
                driverRating={activeOrder.agentTrustScore}
                driverPhone={null}
                driverAvatar={activeOrder.agentAvatar}
                isPriority={activeOrder.isPriority}
                liveDriverCoords={liveDriverCoord}
              />
            ) : (
              <div className="p-8 sm:p-12 text-center bg-slate-50 dark:bg-[#181B22] border-b border-slate-200 dark:border-[#2E3340] space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-500 flex items-center justify-center mx-auto">
                  {currentStatus === 'PLACED' && <Radio className="w-8 h-8 animate-pulse text-cyan-500" />}
                  {currentStatus === 'CONFIRMED' && <ShieldCheck className="w-8 h-8 text-cyan-500" />}
                  {currentStatus === 'AGENT_ASSIGNED' && <Bike className="w-8 h-8 text-cyan-500" />}
                  {currentStatus === 'PICKED_UP' && <Package className="w-8 h-8 text-cyan-500" />}
                  {isDelivered && <Check className="w-8 h-8 text-emerald-500" />}
                  {isCancelled && <XCircle className="w-8 h-8 text-rose-500" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {currentStatus === 'PLACED' && t('orderReceivedDispatched')}
                    {currentStatus === 'CONFIRMED' && t('shopConfirmedInventory')}
                    {currentStatus === 'AGENT_ASSIGNED' && `${activeOrder.agentName || t('assignedRider')} ${t('agentAssignedHeading')}`}
                    {currentStatus === 'PICKED_UP' && t('packageVerifiedPrepared')}
                    {isDelivered && t('deliveredHeading')}
                    {isCancelled && t('orderCancelledHeading')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                    {currentStatus === 'PLACED' && t('locatingClosestDriver')}
                    {currentStatus === 'CONFIRMED' && t('storePackingItems')}
                    {currentStatus === 'AGENT_ASSIGNED' && t('driverEnRoute')}
                    {currentStatus === 'PICKED_UP' && t('driverVerifiedItems')}
                    {isDelivered && t('deliveryCompletedVerified')}
                    {isCancelled && t('noGpsCancelled')}
                  </p>
                </div>
              </div>
            )}

            {/* Rider Information Section */}
            {activeOrder.agentId ? (
              <div className="p-6 bg-white dark:bg-[#1F222B] flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-[#2E3340]">
                <div className="flex items-center gap-4">
                  <img
                    src={activeOrder.agentAvatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'}
                    alt={activeOrder.agentName || 'Delivery Agent'}
                    className="w-14 h-14 rounded-2xl object-cover ring-2 ring-cyan-500"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        {activeOrder.agentName || t('assignedRider')}
                      </h3>
                      <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-500/20">
                        ★ {activeOrder.agentTrustScore || 4.9} {t('verifiedPartner')}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                      <Bike className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{activeOrder.agentVehicle || 'Two Wheeler'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                  {/* Real WhatsApp Chat */}
                  <a
                    href={`https://wa.me/91${(activeOrder.agentPhone || activeOrder.agent?.phone || '9876543210').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hello ${activeOrder.agentName || 'Rider'}, regarding Nearby Delivery Order #${activeOrder.id}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    title={`Open real WhatsApp chat with ${activeOrder.agentName || 'Rider'}`}
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                    <span>WhatsApp</span>
                  </a>

                  {/* Real Email Dispatch */}
                  <a
                    href={`mailto:${activeOrder.agentEmail || activeOrder.agent?.email || 'rider@nearby.in'}?subject=${encodeURIComponent(`Nearby Hyperlocal - Order #${activeOrder.id}`)}&body=${encodeURIComponent(`Hello ${activeOrder.agentName || 'Rider'},\n\nI am contacting you regarding Nearby Delivery Order #${activeOrder.id}.\n\nPickup: ${activeOrder.pickupAddress?.area || 'Hub'}\nDrop: ${activeOrder.dropAddress?.area || 'Customer locality'}\n\nBest regards,\nCustomer`)}`}
                    className="px-3.5 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    title={`Send real Email to ${activeOrder.agentEmail || activeOrder.agent?.email || 'rider@nearby.in'}`}
                  >
                    <Mail className="w-3.5 h-3.5 text-purple-500" />
                    <span>Email</span>
                  </a>

                  {/* Real Direct Call */}
                  <a
                    href={`tel:+91${(activeOrder.agentPhone || activeOrder.agent?.phone || '9876543210').replace(/\D/g, '').slice(-10)}`}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#16181F] dark:hover:bg-[#252833] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#2E3340] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    title={`Call rider (+91 ${(activeOrder.agentPhone || activeOrder.agent?.phone || '9876543210').replace(/\D/g, '').slice(-10)})`}
                  >
                    <Phone className="w-3.5 h-3.5 text-cyan-500" />
                    <span>{t('callRider')}</span>
                  </a>

                  {/* In-App Interactive Chat */}
                  <button
                    onClick={() => setChatModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-cyan-glow transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{t('chatWithRider')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 dark:bg-[#1A1D24] flex items-center justify-between gap-4 border-t border-slate-200 dark:border-[#2E3340]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center animate-pulse">
                    <Radio className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {t('searchingNearestDriver')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('broadcastingOrderDetails')}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Secure Handover OTP & Vertical Status History Timeline */}
        <div className="lg:col-span-5 space-y-6">
          {/* OTP Handover Box */}
          {!isDelivered && !isCancelled && (
            <div className="bg-[#12141A] text-white p-6 rounded-3xl shadow-sm border border-[#2E3340] text-center">
              <div className="flex items-center justify-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>{t('secureHandoverOtp')}</span>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                {t('shareOtpNotice')}
              </p>

              <div className="flex items-center justify-center gap-3">
                <div className="text-3xl sm:text-4xl font-mono font-bold tracking-widest bg-cyan-500/10 px-6 py-3 rounded-2xl border border-cyan-500/30 text-cyan-400 select-all">
                  {activeOrder.deliveryOtp || '482910'}
                </div>
                <button
                  onClick={() => handleCopyOtp(activeOrder.deliveryOtp || '482910')}
                  className="p-3.5 rounded-2xl bg-[#1F222B] hover:bg-[#282C37] transition-colors border border-[#2E3340] cursor-pointer"
                  title="Copy OTP"
                >
                  {copiedOtp ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5 text-slate-300" />}
                </button>
              </div>
            </div>
          )}

          {/* Vertical Status Timeline (Phase 3.2: Render using statusHistory with timestamps) */}
          <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-500" />
                <span>{t('statusTimeline')}</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                {activeOrder.statusHistory?.length || 1} {t('events')}
              </span>
            </div>

            <div className="space-y-6 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-[#2E3340]">
              {CANONICAL_FLOW.map((flowItem, idx) => {
                const historyMatch = activeOrder.statusHistory?.find(
                  (h) => h.status === flowItem.key || (flowItem.key === 'AGENT_ASSIGNED' && h.status === 'ACCEPTED')
                );
                const isPassed = Boolean(historyMatch);
                const isCurrent = currentStatus === flowItem.key || (flowItem.key === 'AGENT_ASSIGNED' && currentStatus === 'ACCEPTED');

                return (
                  <div key={idx} className="relative pl-8 flex items-start justify-between gap-3">
                    <div
                      className={`absolute left-2 top-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#1F222B] ${
                        isCurrent
                          ? 'bg-cyan-500 ring-4 ring-cyan-500/20'
                          : isPassed
                          ? 'bg-emerald-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p
                          className={`text-xs font-bold ${
                            isCurrent
                              ? 'text-cyan-500'
                              : isPassed
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-400'
                          }`}
                        >
                          {flowItem.label}
                        </p>
                        {historyMatch?.at && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(historyMatch.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {flowItem.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Cancel Order Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1F222B] max-w-md w-full rounded-3xl p-6 border border-slate-200 dark:border-[#2E3340] shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {t('cancelDeliveryRequest')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('cancelNotice')}
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t('cancelPlaceholder')}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"
            />
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                {t('keepOrder')}
              </button>
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="px-4 py-2 bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-all"
              >
                {cancelling ? t('loading') : t('confirmCancellation')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Complaint Modal */}
      {showComplaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#1F222B] max-w-md w-full rounded-3xl p-6 border border-slate-200 dark:border-[#2E3340] shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              <span>Report Delivery Issue / Complaint</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit a support ticket regarding Order #{activeOrder.id}. Our operations supervisor will investigate immediately.
            </p>
            <form onSubmit={handleFileComplaint} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Issue Category
                </label>
                <select
                  value={complaintType}
                  onChange={(e) => setComplaintType(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"
                >
                  <option value="DAMAGED_ITEM">Package Damaged / Broken Seal</option>
                  <option value="LATE_DELIVERY">Unusual Delay / ETA Exceeded</option>
                  <option value="WRONG_ITEM">Incorrect Item Delivered</option>
                  <option value="DRIVER_BEHAVIOR">Delivery Agent Behavior</option>
                  <option value="PAYMENT_DISPUTE">Payment / Change Issue</option>
                  <option value="OTHER">Other Query</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Description of Issue
                </label>
                <textarea
                  rows={3}
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  placeholder="Provide specific details about what occurred..."
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComplaintModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingComplaint}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {submittingComplaint ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Smart Substitute Modal */}
      <SmartSubstituteModal
        orderId={activeOrder.id}
        isOpen={showSwapModal}
        onClose={() => setShowSwapModal(false)}
      />

      {/* In-App Order Chat Modal (Customer <-> Assigned Agent) */}
      <OrderInAppChatModal
        isOpen={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        orderId={activeOrder?.id}
        agentName={activeOrder?.agentName}
        agentAvatar={activeOrder?.agentAvatar}
        agentPhone={activeOrder?.agentPhone || activeOrder?.agent?.phone}
        agentEmail={activeOrder?.agentEmail || activeOrder?.agent?.email}
        currentUser={currentUser}
      />
    </div>
  );
};
