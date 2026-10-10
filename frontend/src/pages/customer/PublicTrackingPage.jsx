import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { LeafletLiveMap } from '../../components/tracking/LeafletLiveMap';
import {
  Package,
  Bike,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

const STATUS_STEPS = [
  { key: 'PLACED', label: 'Order Received' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'AGENT_ASSIGNED', label: 'Driver Assigned' },
  { key: 'PICKED_UP', label: 'Picked Up' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' }
];

export const PublicTrackingPage = () => {
  const { token } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchTracking = async () => {
    try {
      const res = await api.getPublicTracking(token);
      if (res.success && res.data) {
        setOrder(res.data);
        setError(null);
      } else {
        setError(res.message || 'Tracking link is invalid or expired.');
      }
    } catch (err) {
      setError('Unable to load live tracking details. Please verify the link.');
    } finally {
      setLoading(false);
      setLastRefreshed(Date.now());
    }
  };

  useEffect(() => {
    fetchTracking();
    const interval = setInterval(fetchTracking, 10000); // 10s auto-poll for live updates
    return () => clearInterval(interval);
  }, [token]);

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin mb-4" />
        <h2 className="text-xl font-bold">Connecting to Live Radar...</h2>
        <p className="text-xs text-slate-400 mt-1">Retrieving verified telemetry for delivery</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold">Tracking Link Unavailable</h2>
        <p className="text-sm text-slate-400 max-w-md mt-2 mb-6">
          {error || 'This public tracking link has expired or the order identifier is invalid.'}
        </p>
        <Link
          to="/"
          className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-sm transition-colors shadow-cyan-glow"
        >
          Return to Nearby Home
        </Link>
      </div>
    );
  }

  // Calculate current step index
  const normalizedStatus =
    order.status === 'SEARCHING'
      ? 'CONFIRMED'
      : order.status === 'IN_TRANSIT'
      ? 'OUT_FOR_DELIVERY'
      : order.status;

  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.key === normalizedStatus);
  const activeIndex = currentStepIndex !== -1 ? currentStepIndex : 0;
  const isDelivered = order.status === 'DELIVERED';
  const isCancelled = order.status === 'CANCELLED';

  const pickupCoord = {
    lat: order.pickupArea?.lat || 12.9784,
    lng: order.pickupArea?.lng || 77.6408
  };
  const dropCoord = {
    lat: order.dropArea?.lat || 12.9352,
    lng: order.dropArea?.lng || 77.6245
  };
  const driverCoord = order.liveDriverLocation
    ? {
        lat: order.liveDriverLocation.lat,
        lng: order.liveDriverLocation.lng
      }
    : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Banner */}
      <header className="bg-slate-900/90 border-b border-slate-800 backdrop-blur-md px-4 sm:px-6 py-3.5 sticky top-0 z-30 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-cyan-400 flex items-center justify-center font-black text-white text-sm shadow-cyan-glow">
            N
          </div>
          <div>
            <span className="font-black text-base tracking-tight text-white">Nearby</span>
            <span className="text-[10px] text-cyan-400 block -mt-1 font-semibold uppercase tracking-wider">
              Live Fleet Telemetry
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={copyShareLink}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <ExternalLink className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied Link' : 'Share'}</span>
          </button>
          <button
            onClick={fetchTracking}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Refresh location"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tracking Status & Details */}
        <div className="lg:col-span-6 space-y-6">
          {/* Order Header Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-xs text-slate-400 font-mono">TRACKING ID</span>
                <h1 className="text-xl font-mono font-bold text-white">#{order.orderId}</h1>
              </div>
              <div
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isDelivered
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : isCancelled
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 animate-pulse'
                }`}
              >
                ● {order.status?.replace('_', ' ')}
              </div>
            </div>

            {/* ETA Highlight */}
            {!isDelivered && !isCancelled && (
              <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-800/40 flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-cyan-300 font-semibold uppercase">Estimated Delivery</div>
                    <div className="text-lg font-bold text-white">
                      {order.estimatedArrivalMins ? `~${order.estimatedArrivalMins} Minutes` : 'On the Way'}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <span>GPS Telemetry</span>
                  <div className="text-emerald-400 font-mono text-xs font-bold">LIVE RADAR</div>
                </div>
              </div>
            )}

            {/* Progress Stepper */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Live Delivery Milestones
              </div>
              <div className="space-y-3">
                {STATUS_STEPS.map((step, idx) => {
                  const isDone = idx <= activeIndex && !isCancelled;
                  const isCurrent = idx === activeIndex && !isCancelled && !isDelivered;

                  return (
                    <div key={step.key} className="flex items-center gap-3.5">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                          isDone
                            ? 'bg-cyan-500 text-white shadow-cyan-glow'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        } ${isCurrent ? 'ring-4 ring-cyan-500/30 animate-pulse' : ''}`}
                      >
                        {isDone ? '✓' : idx + 1}
                      </div>
                      <div className="flex-1 flex items-center justify-between">
                        <span
                          className={`text-xs font-semibold ${
                            isDone ? 'text-white' : 'text-slate-500'
                          } ${isCurrent ? 'text-cyan-400 font-bold' : ''}`}
                        >
                          {step.label}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] text-cyan-400 font-mono font-bold uppercase bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                            In Progress
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Assigned Driver Card */}
          {order.assignedAgent && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-cyan-400 text-white flex items-center justify-center font-bold text-lg shadow-cyan-glow">
                  <Bike className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-slate-400 font-medium">Assigned Delivery Rider</div>
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    <span>{order.assignedAgent.name}</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Rating: ⭐ {order.assignedAgent.rating || '4.9'} • Verified Fleet
                  </div>
                </div>
              </div>

              {order.maskedPhone && (
                <a
                  href={`tel:${order.maskedPhone}`}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Rider</span>
                </a>
              )}
            </div>
          )}

          {/* Route Overview */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Route Details
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-white">Pickup Location</div>
                <div className="text-xs text-slate-400">{order.pickupArea?.area || 'Local Hub'}</div>
              </div>
            </div>
            <div className="border-l-2 border-dashed border-slate-700 ml-2 h-4" />
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-white">Delivery Destination</div>
                <div className="text-xs text-slate-400">{order.dropArea?.area || 'Customer Locality'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Telemetry Map */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl flex-1 flex flex-col min-h-[420px]">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-slate-200">Live Satellite Radar</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">
                Updated {new Date(lastRefreshed).toLocaleTimeString()}
              </span>
            </div>

            <div className="flex-1 w-full relative">
              <LeafletLiveMap
                pickupCoords={pickupCoord}
                dropCoords={dropCoord}
                driverCoords={driverCoord}
                orderStatus={order.status}
                isLive={true}
              />
            </div>
          </div>

          <div className="text-center mt-4">
            <p className="text-xs text-slate-500">
              Nearby Hyperlocal Logistics • Real-time GPS Telemetry & Encrypted Delivery Shield
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
export default PublicTrackingPage;
