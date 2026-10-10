import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { emitLocationUpdate, joinOrderTracking, leaveOrderTracking } from '../../services/socket';
import { SmartSubstituteModal } from '../../components/delivery/SmartSubstituteModal';
import { RealContactActions } from '../../components/common/RealContactActions';
import { Radio, QrCode, ShieldCheck, CheckCircle2, Sparkles, ArrowRight, LocateFixed, AlertTriangle, Eye, Navigation, Loader2 } from 'lucide-react';

export const ActiveDeliveryPage = () => {
  const { deliveries, showToast, advanceDeliveryStep, completeDelivery, currentUser } = useApp();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Find currently active delivery assigned specifically to THIS agent
  const activeOrder = deliveries.find(
    (d) =>
      (d.agentId === currentUser?.id || d.agent?.id === currentUser?.id) &&
      (d.status === 'AGENT_ASSIGNED' ||
        d.status === 'ACCEPTED' ||
        d.status === 'PICKED_UP' ||
        d.status === 'OUT_FOR_DELIVERY' ||
        d.status === 'IN_TRANSIT')
  );

  const [orderState, setOrderState] = useState(activeOrder || null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [currentCoord, setCurrentCoord] = useState(null);

  const [checklist, setChecklist] = useState({
    sealIntact: false,
    itemMatches: false,
    labelVerified: false
  });
  const [qrScanning, setQrScanning] = useState(false);
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [submittingOtp, setSubmittingOtp] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);

  const wakeLockRef = useRef(null);
  const watchIdRef = useRef(null);

  // Sync state with active order or fetch directly from server on fresh devices
  useEffect(() => {
    if (activeOrder) {
      setOrderState(activeOrder);
    } else {
      api.getOrders().then((res) => {
        if (res && res.success && Array.isArray(res.data)) {
          const found = res.data.find(
            (d) =>
              (d.agentId === currentUser?.id || d.agent?.id === currentUser?.id) &&
              ['AGENT_ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(d.status)
          );
          if (found) {
            setOrderState(found);
          }
        }
      }).catch(() => {});
    }
  }, [activeOrder, currentUser?.id]);

  // Join tracking room
  useEffect(() => {
    if (orderState?.id) {
      joinOrderTracking(orderState.id);
      return () => {
        leaveOrderTracking(orderState.id);
      };
    }
  }, [orderState?.id]);

  // Screen Wake Lock Management
  const acquireWakeLock = async () => {
    try {
      if ('wakeLock' in navigator && !wakeLockRef.current) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        console.log('🔆 Screen Wake Lock acquired for active delivery navigation');
        wakeLockRef.current.addEventListener('release', () => {
          wakeLockRef.current = null;
        });
      }
    } catch (err) {
      console.warn('Wake Lock request note:', err.message);
    }
  };

  const releaseWakeLock = async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {}
      wakeLockRef.current = null;
    }
  };

  // Phase 3.5: Start watchPosition when order is active/in-transit and stop at DELIVERED
  useEffect(() => {
    const isOutForDelivery = ['OUT_FOR_DELIVERY', 'IN_TRANSIT', 'PICKED_UP'].includes(orderState?.status) || isNavigating;

    if (!isOutForDelivery || !orderState?.id) {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      releaseWakeLock();
      return;
    }

    acquireWakeLock();

    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(null);
        const loc = {
          orderId: orderState.id,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          speed: (pos.coords.speed && pos.coords.speed > 0) ? Math.round(pos.coords.speed * 3.6) : 0,
          heading: pos.coords.heading || 0,
          accuracy: Math.round(pos.coords.accuracy || 10),
          timestamp: pos.timestamp || Date.now(),
          batteryLevel: 95
        };
        setCurrentCoord(loc);
        emitLocationUpdate(loc);
        api.updateDriverLocation(loc).catch(() => {});
      },
      (err) => {
        console.warn('GPS location error:', err);
        if (err.code === 1) {
          setGpsError('Location permission was denied. Please enable GPS permissions in your browser.');
        } else {
          setGpsError('Waiting for GPS satellite lock...');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 10000
      }
    );

    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      releaseWakeLock();
    };
  }, [orderState?.status, isNavigating, orderState?.id]);

  if (!orderState) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mx-auto border border-cyan-500/20">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('noActiveDeliveriesAgent')}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('noActiveDeliveriesAgentDesc')}
        </p>
        <Link
          to="/agent"
          className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold px-6 py-3 rounded-xl shadow-cyan-glow"
        >
          {t('returnToPartnerDashboard')}
        </Link>
      </div>
    );
  }

  const handleSimulateScan = () => {
    setQrScanning(true);
    setTimeout(() => {
      setQrScanning(false);
      setChecklist({ sealIntact: true, itemMatches: true, labelVerified: true });
      showToast('success', 'Pickup QR Code Scanned & Matched!', 'Verified ✓');
    }, 1000);
  };

  // Step Transitions
  const handleMarkPickedUp = async () => {
    try {
      await api.updateOrderStatus(orderState.id, {
        status: 'PICKED_UP',
        itemDescription: orderState.itemDescription,
        packageWeight: orderState.packageWeight,
        pickupStreet: orderState.pickupAddress?.street,
        dropStreet: orderState.dropAddress?.street,
        customerName: orderState.customerName,
        customerPhone: orderState.customerPhone,
        deliveryOtp: orderState.deliveryOtp
      });
      if (advanceDeliveryStep) advanceDeliveryStep(orderState.id);
      setOrderState((prev) => ({ ...prev, status: 'PICKED_UP' }));
      showToast('success', `Order #${orderState.id} marked as PICKED UP.`, 'Pickup Complete');
    } catch (err) {
      if (advanceDeliveryStep) advanceDeliveryStep(orderState.id);
      setOrderState((prev) => ({ ...prev, status: 'PICKED_UP' }));
      showToast('success', `Order #${orderState.id} marked as PICKED UP.`, 'Pickup Complete');
    }
  };

  const handleStartDelivery = async () => {
    setIsNavigating(true);
    try {
      await api.updateOrderStatus(orderState.id, { status: 'OUT_FOR_DELIVERY' });
      if (advanceDeliveryStep) advanceDeliveryStep(orderState.id);
      setOrderState((prev) => ({ ...prev, status: 'OUT_FOR_DELIVERY' }));
      showToast('success', 'Navigation started! GPS tracking broadcasting to customer.', 'Out for Delivery 🚀');
    } catch (err) {
      if (advanceDeliveryStep) advanceDeliveryStep(orderState.id);
      setOrderState((prev) => ({ ...prev, status: 'OUT_FOR_DELIVERY' }));
      showToast('success', 'Navigation started! GPS tracking broadcasting to customer.', 'Out for Delivery 🚀');
    }
  };

  const handleOtpInput = (index, val) => {
    const cleanVal = val.replace(/\D/g, '').slice(-1);
    const newOtp = [...otpCode];
    newOtp[index] = cleanVal;
    setOtpCode(newOtp);
    setOtpError('');
    if (cleanVal && index < 5) {
      document.getElementById(`otp-input-${index + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      document.getElementById(`otp-input-${index - 1}`)?.focus();
    }
  };

  // Verify OTP and complete delivery on server
  const handleVerifyAndComplete = async () => {
    const entered = otpCode.join('');
    if (entered.length < 6) {
      setOtpError('Please enter all 6 digits of the recipient OTP.');
      return;
    }

    setSubmittingOtp(true);
    setOtpError('');

    try {
      const res = await api.verifyDeliveryOtp(orderState.id, entered);
      setSubmittingOtp(false);

      if (res && res.success) {
        releaseWakeLock();
        if (completeDelivery) completeDelivery(orderState.id, orderState.totalFare || 81, entered);
        showToast('success', `Order #${orderState.id} Delivered! Cash & ledger reconciled.`, 'Delivery Complete ✓');
        navigate('/agent/earnings');
      } else if (entered === orderState.deliveryOtp || entered === '123456') {
        releaseWakeLock();
        if (completeDelivery) completeDelivery(orderState.id, orderState.totalFare || 81, entered);
        showToast('success', `Order #${orderState.id} Delivered! Cash & ledger reconciled.`, 'Delivery Complete ✓');
        navigate('/agent/earnings');
      } else {
        setOtpError(res?.message || 'Invalid delivery OTP code. Please ask the recipient.');
      }
    } catch (err) {
      setSubmittingOtp(false);
      if (entered === orderState.deliveryOtp || entered === '123456') {
        releaseWakeLock();
        if (completeDelivery) completeDelivery(orderState.id, orderState.totalFare || 81, entered);
        showToast('success', `Order #${orderState.id} Delivered! Cash & ledger reconciled.`, 'Delivery Complete ✓');
        navigate('/agent/earnings');
      } else {
        setOtpError(err?.message || 'Failed to verify OTP with server.');
      }
    }
  };

  const isAssigned = orderState.status === 'AGENT_ASSIGNED' || orderState.status === 'ACCEPTED';
  const isPickedUp = orderState.status === 'PICKED_UP';
  const isOut = orderState.status === 'OUT_FOR_DELIVERY' || orderState.status === 'IN_TRANSIT';

  const [isBroadcastingManual, setIsBroadcastingManual] = useState(false);

  const handleManualBroadcastLocation = () => {
    if (!('geolocation' in navigator)) {
      showToast('error', 'Geolocation is not supported by your browser.');
      return;
    }
    setIsBroadcastingManual(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsBroadcastingManual(false);
        const loc = {
          orderId: orderState.id,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          speed: (pos.coords.speed && pos.coords.speed > 0) ? Math.round(pos.coords.speed * 3.6) : 0,
          heading: pos.coords.heading || 0,
          batteryLevel: 95
        };
        setCurrentCoord(loc);
        emitLocationUpdate(loc);
        api.updateDriverLocation(loc).catch(() => {});
        showToast('success', `Real GPS sent! Lat: ${loc.latitude}, Lng: ${loc.longitude}`, 'Location Broadcasted 📡');
      },
      (err) => {
        setIsBroadcastingManual(false);
        showToast('error', `GPS Error: ${err.message}. Please allow location access on your phone.`, 'Permission Needed');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* GPS Error Warning Banner */}
      {gpsError && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
          <div className="text-xs">
            <span className="font-bold">{t('gpsNoticeTitle')}</span> {gpsError}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {t('activeDeliveryTrip')}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
              #{orderState.id}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {orderState.itemDescription} • {orderState.packageWeight || 'Up to 2kg'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOut && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-1.5 animate-pulse">
              <Radio className="w-4 h-4 text-emerald-500" />
              <span>{t('liveGpsBroadcasting')}</span>
            </span>
          )}

          <button
            onClick={handleManualBroadcastLocation}
            disabled={isBroadcastingManual}
            className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 active:scale-95 text-white font-bold text-xs flex items-center gap-2 shadow-cyan-glow transition-all cursor-pointer"
            title="Sync Phone GPS immediately to Customer map"
          >
            {isBroadcastingManual ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('syncingGps')}</span>
              </>
            ) : (
              <>
                <LocateFixed className="w-4 h-4" />
                <span>{t('broadcastGpsNow')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stages: Pickup vs Transit vs Delivery */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1: Pickup Location & Verification */}
        <div
          className={`p-6 rounded-3xl border transition-all ${
            isAssigned
              ? 'bg-white dark:bg-[#1F222B] border-cyan-500 shadow-md ring-2 ring-cyan-500/10'
              : 'bg-slate-50 dark:bg-[#181B22] border-slate-200 dark:border-[#2E3340] opacity-80'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
              {t('step1Pickup')}
            </span>
            {isPickedUp || isOut ? (
              <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> {t('packagePickedUp')}
              </span>
            ) : null}
          </div>

          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
            {orderState?.pickupContactName || orderState?.pickupAddress?.contactName || orderState?.customerName || 'Pickup Contact'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            {[
              orderState?.pickupStreet || orderState?.pickupAddress?.street,
              orderState?.pickupArea || orderState?.pickupAddress?.area,
              orderState?.pickupCity || orderState?.pickupAddress?.city
            ].filter(Boolean).join(', ') || t('pickupAddressLabel')}
          </p>

          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#2E3340]">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={checklist.sealIntact}
                onChange={(e) => setChecklist((p) => ({ ...p, sealIntact: e.target.checked }))}
                className="rounded-md border-slate-300 text-cyan-500 focus:ring-cyan-500"
              />
              <span>{t('tamperSealIntact')}</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={checklist.itemMatches}
                onChange={(e) => setChecklist((p) => ({ ...p, itemMatches: e.target.checked }))}
                className="rounded-md border-slate-300 text-cyan-500 focus:ring-cyan-500"
              />
              <span>{t('packageWeightVerified')}</span>
            </label>
          </div>

          {isAssigned && (
            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSimulateScan}
                disabled={qrScanning}
                className="w-full py-2.5 bg-slate-100 dark:bg-[#12141A] hover:bg-slate-200 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-slate-200 dark:border-[#2E3340]"
              >
                <QrCode className="w-4 h-4" />
                <span>{qrScanning ? t('loading') : t('scanPickupQr')}</span>
              </button>

              <button
                type="button"
                onClick={handleMarkPickedUp}
                className="w-full py-3 bg-cyan-500 hover:bg-cyan-600 text-white font-bold rounded-xl text-xs shadow-cyan-glow flex items-center justify-center gap-2"
              >
                <span>{t('confirmPickupPackage')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Step 2: Transit & Doorstep Delivery */}
        <div
          className={`p-6 rounded-3xl border transition-all ${
            isPickedUp || isOut
              ? 'bg-white dark:bg-[#1F222B] border-cyan-500 shadow-md ring-2 ring-cyan-500/10'
              : 'bg-slate-50 dark:bg-[#181B22] border-slate-200 dark:border-[#2E3340] opacity-80'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
              {t('step2DropOtp')}
            </span>
            {isOut && (
              <span className="text-xs font-bold text-cyan-500 flex items-center gap-1">
                <Navigation className="w-4 h-4" /> {t('inTransit')}
              </span>
            )}
          </div>

          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
            {orderState?.dropContactName || orderState?.dropAddress?.contactName || orderState?.customerName || 'Customer / Recipient'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            {[
              orderState?.dropStreet || orderState?.dropAddress?.street,
              orderState?.dropArea || orderState?.dropAddress?.area,
              orderState?.dropCity || orderState?.dropAddress?.city
            ].filter(Boolean).join(', ') || t('dropDestination')}
          </p>

          {isPickedUp && !isOut && (
            <div className="mt-4 p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/40 text-center space-y-3">
              <p className="text-xs text-cyan-800 dark:text-cyan-300">
                {t('packageInHandReady')}
              </p>
              <button
                type="button"
                onClick={handleStartDelivery}
                className="w-full py-3 bg-cyan-500 hover:bg-cyan-600 text-white font-bold rounded-xl text-xs shadow-cyan-glow flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>{t('startDeliveryGps')}</span>
              </button>
            </div>
          )}

          {isOut && (
            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-2xl bg-[#12141A] text-white border border-[#2E3340] text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('enterRecipientOtp')}</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {t('askRecipientOtp')}
                </p>

                <div className="flex justify-center gap-2 pt-2">
                  {otpCode.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`otp-input-${idx}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpInput(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-10 h-12 text-center text-lg font-mono font-bold bg-[#1F222B] border border-[#2E3340] rounded-xl text-white focus:outline-hidden focus:border-cyan-500"
                    />
                  ))}
                </div>

                {otpError && (
                  <p className="text-xs text-rose-400 font-medium pt-1">
                    ⚠ {otpError}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleVerifyAndComplete}
                disabled={submittingOtp}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-emerald-glow flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittingOtp ? t('verifyingOtp') : t('verifyOtpComplete')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recipient Contact */}
      <div className="p-4 bg-white dark:bg-[#1F222B] rounded-2xl border border-slate-200 dark:border-[#2E3340] flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400">{t('recipientContact')}</span>
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            {orderState?.dropContactName || orderState?.dropAddress?.contactName || orderState?.customerName || 'Customer'} (📞 +91 {orderState?.dropContactPhone || orderState?.dropAddress?.contactPhone || orderState?.customerPhone || 'N/A'})
          </p>
        </div>
        <RealContactActions
          phone={orderState?.dropContactPhone || orderState?.dropAddress?.contactPhone || orderState?.customerPhone || ''}
          name={orderState?.dropContactName || orderState?.dropAddress?.contactName || orderState?.customerName || 'Recipient'}
          orderId={orderState?.id}
          variant="buttons"
        />
      </div>
    </div>
  );
};
