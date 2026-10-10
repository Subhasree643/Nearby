import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { 
  MapPin, Plus, Edit2, Trash2, Power, Zap, 
  Users, CheckCircle2, AlertTriangle, RefreshCw, X, ShieldAlert, Navigation, Compass
} from 'lucide-react';
import { ZoneCoverageMap } from './ZoneCoverageMap';

const CITY_PRESETS = [
  { city: 'Tirunelveli', name: 'Tirunelveli Central Hub', code: 'TNV-CENTRAL', lat: 8.7286, lng: 77.7274, radius: 12 },
  { city: 'Tirunelveli', name: 'Palayamkottai Delivery Hub', code: 'TNV-PALAYAM', lat: 8.7139, lng: 77.7567, radius: 10 },
  { city: 'Chennai', name: 'Adyar-OMR Express Hub', code: 'CHN-ADYAR', lat: 13.0012, lng: 80.2565, radius: 6 },
  { city: 'Madurai', name: 'Madurai Meenakshi Central Hub', code: 'MDU-CENTRAL', lat: 9.9195, lng: 78.1194, radius: 8 },
  { city: 'Coimbatore', name: 'RS Puram-Gandhipuram Corridor', code: 'CBE-CENTRAL', lat: 11.0168, lng: 76.9558, radius: 8 },
  { city: 'Mumbai', name: 'Bandra-BKC Corridor', code: 'MUM-BANDRA', lat: 19.0596, lng: 72.8295, radius: 7 },
  { city: 'Delhi NCR', name: 'Connaught Place Central', code: 'DEL-CP', lat: 28.6304, lng: 77.2177, radius: 8 },
  { city: 'Hyderabad', name: 'Hitec City Innovation Zone', code: 'HYD-HITEC', lat: 17.4474, lng: 78.3762, radius: 7 },
  { city: 'Pune', name: 'Koregaon Park Delivery Hub', code: 'PUN-KP', lat: 18.5362, lng: 73.8940, radius: 5 },
];

export const ServiceZoneManager = () => {
  const { showToast } = useApp();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeZoneId, setActiveZoneId] = useState(null);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    city: '',
    lat: '',
    lng: '',
    radiusKm: 5,
    baseFare: 35,
    perKmFare: 12,
    maxDeliveryKm: 15,
    surgeMultiplier: 1.0,
    surgeReason: 'Standard Operation',
    isActive: true
  });

  const fetchZones = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAllZonesAdmin();
      if (res.success && Array.isArray(res.data)) {
        setZones(res.data);
      } else {
        setZones([]);
      }
    } catch (err) {
      console.error('Failed to load zones:', err);
      setError('Unable to load operational service zones from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
  }, []);

  const handleApplyPreset = (preset) => {
    setFormData(prev => ({
      ...prev,
      city: preset.city,
      name: preset.name,
      code: preset.code,
      lat: preset.lat,
      lng: preset.lng,
      radiusKm: preset.radius
    }));
  };

  const handleToggleZone = async (zone) => {
    try {
      const updatedStatus = !zone.isActive;
      const res = await api.updateZone(zone._id, { isActive: updatedStatus });
      if (res.success) {
        setZones(prev => prev.map(z => z._id === zone._id ? { ...z, isActive: updatedStatus } : z));
        showToast(
          updatedStatus ? 'success' : 'info',
          `Zone "${zone.name}" is now ${updatedStatus ? 'ACTIVE' : 'DEACTIVATED'}.`,
          'Zone Status'
        );
      } else {
        showToast('error', res.message || 'Failed to update zone status', 'Error');
      }
    } catch {
      showToast('error', 'Error toggling zone status', 'Network Error');
    }
  };

  const handleDeleteZone = async (zone) => {
    if (!window.confirm(`Are you sure you want to permanently delete service zone "${zone.name}"?`)) return;
    try {
      const res = await api.deleteZone(zone._id);
      if (res.success) {
        setZones(prev => prev.filter(z => z._id !== zone._id));
        showToast('success', `Zone "${zone.name}" deleted successfully.`, 'Zone Deleted');
      } else {
        showToast('error', res.message || 'Failed to delete zone', 'Error');
      }
    } catch {
      showToast('error', 'Error deleting zone', 'Network Error');
    }
  };

  const handleOpenAdd = () => {
    setEditingZone(null);
    setFormData({
      name: '',
      code: '',
      city: '',
      lat: '',
      lng: '',
      radiusKm: 5,
      baseFare: 35,
      perKmFare: 12,
      maxDeliveryKm: 15,
      surgeMultiplier: 1.0,
      surgeReason: 'Standard Operation',
      isActive: true
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (zone) => {
    setEditingZone(zone);
    setFormData({
      name: zone.name,
      code: zone.code || '',
      city: zone.city || '',
      lat: zone.centerCoords?.lat ?? zone.center?.coordinates?.[1] ?? '',
      lng: zone.centerCoords?.lng ?? zone.center?.coordinates?.[0] ?? '',
      radiusKm: zone.radiusKm || 5,
      baseFare: zone.baseFare || 35,
      perKmFare: zone.perKmFare || 12,
      maxDeliveryKm: zone.maxDeliveryKm || 15,
      surgeMultiplier: zone.surgeMultiplier || 1.0,
      surgeReason: zone.surgeReason || 'Standard Operation',
      isActive: zone.isActive !== false
    });
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        city: formData.city.trim(),
        lat: Number(formData.lat),
        lng: Number(formData.lng),
        radiusKm: Number(formData.radiusKm),
        baseFare: Number(formData.baseFare),
        perKmFare: Number(formData.perKmFare),
        maxDeliveryKm: Number(formData.maxDeliveryKm),
        surgeMultiplier: Number(formData.surgeMultiplier),
        surgeReason: formData.surgeReason.trim(),
        isActive: formData.isActive
      };

      if (editingZone) {
        const res = await api.updateZone(editingZone._id, payload);
        if (res.success) {
          showToast('success', `Zone "${payload.name}" updated successfully!`, 'Zone Updated');
          setShowAddModal(false);
          fetchZones();
        } else {
          showToast('error', res.message || 'Failed to update zone', 'Error');
        }
      } else {
        const res = await api.createZone(payload);
        if (res.success) {
          showToast('success', `New Service Zone "${payload.name}" deployed in ${payload.city}!`, 'Zone Created');
          setShowAddModal(false);
          fetchZones();
        } else {
          showToast('error', res.message || 'Failed to create zone', 'Error');
        }
      }
    } catch {
      showToast('error', 'Operation failed. Check inputs.', 'Error');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Metrics
  const totalSubscribers = zones.reduce((acc, z) => acc + (z.notificationSubscribers?.length || 0), 0);
  const activeCount = zones.filter(z => z.isActive).length;
  const uniqueCities = Array.from(new Set(zones.map(z => z.city))).filter(Boolean);

  return (
    <div className="bg-white dark:bg-[#16181F] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#2E3340]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-500">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Service Zones & Fleet Boundaries</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Zero-hardcoding coverage: deploy, configure rates, and activate delivery corridors in any city.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchZones}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-[#2E3340] hover:bg-slate-100 dark:hover:bg-[#1F222B] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="Refresh Zones"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-500' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-md shadow-cyan-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service Zone</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200/70 dark:border-[#2E3340]/70">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Active Corridors</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            <span className="text-cyan-500">{activeCount}</span> / {zones.length}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200/70 dark:border-[#2E3340]/70">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Cities Covered</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            {uniqueCities.length || 0}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200/70 dark:border-[#2E3340]/70">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Launch Waitlist</div>
          <div className="text-lg font-black text-amber-500 mt-0.5 flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>{totalSubscribers} leads</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200/70 dark:border-[#2E3340]/70">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Dynamic Pricing</div>
          <div className="text-lg font-black text-emerald-500 mt-0.5 flex items-center gap-1">
            <Zap className="w-4 h-4" />
            <span>Active</span>
          </div>
        </div>
      </div>

      {/* Live Operational Coverage Map */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-cyan-500 animate-spin-slow" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Live Geographic Coverage Map
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Real-time hub pins & operational radius circles (e.g. Tirunelveli 12 km)
          </span>
        </div>
        <ZoneCoverageMap 
          zones={zones} 
          activeZoneId={activeZoneId} 
          onSelectZone={(z) => setActiveZoneId(z._id || z.id)} 
        />
      </div>

      {/* Zone Cards Grid */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin text-cyan-500" />
          <span className="text-xs">Loading operational service hubs...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : zones.length === 0 ? (
        <div className="py-12 text-center text-slate-400 space-y-3">
          <MapPin className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-xs font-semibold">No operational service zones found. Click "Add Service Zone" to launch your first hub.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {zones.map((zone) => {
            const coords = zone.centerCoordinates?.coordinates || [77.6408, 12.9784];
            return (
              <div 
                key={zone._id} 
                className={`p-5 rounded-2xl border transition-all ${
                  zone.isActive 
                    ? 'bg-slate-50/80 dark:bg-[#12141A] border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/50' 
                    : 'bg-slate-100/50 dark:bg-[#0D0F14] border-slate-200/50 dark:border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        {zone.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
                        {zone.code || 'ZONE'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium flex items-center gap-1.5">
                      <Navigation className="w-3 h-3 text-cyan-500" />
                      <span>{zone.city}</span>
                      <span>•</span>
                      <span>{zone.radiusKm} km radius</span>
                      <span>•</span>
                      <span>Max {zone.maxDeliveryKm || 15} km</span>
                    </div>
                  </div>

                  {/* Toggle Active Switch */}
                  <button
                    type="button"
                    onClick={() => handleToggleZone(zone)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      zone.isActive
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    <span>{zone.isActive ? 'Active' : 'Offline'}</span>
                  </button>
                </div>

                {/* Rates & Surge Bar */}
                <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-[#2E3340]/60 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Base Rate</div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 font-mono mt-0.5">₹{zone.baseFare}</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Per-Km</div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 font-mono mt-0.5">₹{zone.perKmFare}/km</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Surge Rate</div>
                    <div className={`font-bold font-mono mt-0.5 ${zone.surgeMultiplier > 1 ? 'text-amber-500' : 'text-slate-700 dark:text-slate-300'}`}>
                      {zone.surgeMultiplier}x
                    </div>
                  </div>
                </div>

                {/* Footer with Subscribers & Actions */}
                <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-[#2E3340]/60 flex items-center justify-between text-xs">
                  <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
                    <Users className="w-3 h-3" />
                    <span>{zone.notificationSubscribers?.length || 0} launch waitlist leads</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(zone)}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-[#1F222B] text-slate-500 hover:text-cyan-500 transition-colors cursor-pointer"
                      title="Edit Zone Parameters"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteZone(zone)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
                      title="Delete Zone"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Zone Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#16181F] border border-slate-200 dark:border-[#2E3340] rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {editingZone ? `Edit Zone: ${editingZone.name}` : 'Deploy New Service Zone'}
                  </h3>
                  <p className="text-xs text-slate-500">Configure real-time fleet coverage and authoritatively computed fares.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick City Presets (for new zone) */}
            {!editingZone && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Quick Launch City Presets
                </label>
                <div className="flex flex-wrap gap-2">
                  {CITY_PRESETS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(p)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-[#1F222B] hover:bg-cyan-500/10 hover:text-cyan-500 border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      {p.city} ({p.name.split(' ')[0]})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Zone Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Bandra-BKC Delivery Hub"
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-hidden focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    City Name *
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="e.g. Mumbai, Chennai, Delhi"
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-hidden focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Zone Code *
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g. MUM-BANDRA"
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 font-mono font-bold focus:outline-hidden focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Center Lat
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.lat}
                    onChange={(e) => setFormData(prev => ({ ...prev, lat: e.target.value }))}
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-hidden focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Center Lng
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.lng}
                    onChange={(e) => setFormData(prev => ({ ...prev, lng: e.target.value }))}
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-hidden focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Radius (km)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="50"
                    value={formData.radiusKm}
                    onChange={(e) => setFormData(prev => ({ ...prev, radiusKm: e.target.value }))}
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Max Delivery (km)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="60"
                    value={formData.maxDeliveryKm}
                    onChange={(e) => setFormData(prev => ({ ...prev, maxDeliveryKm: e.target.value }))}
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Base Fare (₹)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="300"
                    value={formData.baseFare}
                    onChange={(e) => setFormData(prev => ({ ...prev, baseFare: e.target.value }))}
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Per-Km Rate (₹)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="50"
                    value={formData.perKmFare}
                    onChange={(e) => setFormData(prev => ({ ...prev, perKmFare: e.target.value }))}
                    required
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Surge Pricing Controls */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" /> Surge Multiplier
                  </span>
                  <span className="font-mono text-sm">{formData.surgeMultiplier}x</span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={formData.surgeMultiplier}
                  onChange={(e) => setFormData(prev => ({ ...prev, surgeMultiplier: Number(e.target.value) }))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.surgeReason}
                  onChange={(e) => setFormData(prev => ({ ...prev, surgeReason: e.target.value }))}
                  placeholder="Reason (e.g. Heavy Rain / Peak Traffic / Normal)"
                  className="w-full bg-white dark:bg-[#16181F] border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-[#1F222B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-md shadow-cyan-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {formSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{editingZone ? 'Save Changes' : 'Deploy Zone'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
