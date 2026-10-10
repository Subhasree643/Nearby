import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { FORMAT_RUPEE } from '../../theme/colors';
import { Send, RotateCcw, Zap, MapPin, Package, AlertTriangle, Sparkles, ArrowRight, User, Calendar, Bike, CheckCircle2, Navigation } from 'lucide-react';
export const SendParcelPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { currentUser, savedRecipients, availableDrivers } = useApp();
    const directionParam = searchParams.get('direction') === 'RECEIVE' ? 'RECEIVE' : 'SEND';
    // Form State
    const [direction, setDirection] = useState(directionParam);
    const [timing, setTiming] = useState('NOW');
    const [scheduledDate, setScheduledDate] = useState('2026-10-02T17:30');
    // Driver Assignment Preference State
    const [assignmentMode, setAssignmentMode] = useState('AUTO_BROADCAST');
    const [selectedDriverId, setSelectedDriverId] = useState(availableDrivers[0]?.id || '');

    useEffect(() => {
        if (!selectedDriverId && availableDrivers.length > 0) {
            setSelectedDriverId(availableDrivers[0].id);
        }
    }, [availableDrivers, selectedDriverId]);
    
    // Service Zones & Serviceability State
    const [availableZones, setAvailableZones] = useState([]);
    const [activeZone, setActiveZone] = useState(null);
    const [serviceCheck, setServiceCheck] = useState({
        checked: false,
        serviceable: true,
        reason: '',
        message: '',
        zone: null,
        fareBreakdown: null,
        distanceKm: 4.2
    });
    const [notifyEmail, setNotifyEmail] = useState(currentUser?.email || '');
    const [notifyPhone, setNotifyPhone] = useState(currentUser?.phone || '');
    const [notifySubscribed, setNotifySubscribed] = useState(false);
    const [notifySubmitting, setNotifySubmitting] = useState(false);

    // Locations
    const [pickupAddress, setPickupAddress] = useState({
        street: '',
        area: '',
        city: '',
        landmark: '',
        contactName: currentUser?.fullName || currentUser?.username || '',
        contactPhone: currentUser?.phone || '',
        coords: null
    });
    const [dropAddress, setDropAddress] = useState({
        street: '',
        area: '',
        city: '',
        landmark: '',
        contactName: '',
        contactPhone: '',
        coords: null
    });
    // Package Details
    const [itemDescription, setItemDescription] = useState('');
    const [packageWeight, setPackageWeight] = useState('Up to 2 kg');
    const [isPriority, setIsPriority] = useState(false);
    // Validation
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [gpsLoadingPickup, setGpsLoadingPickup] = useState(false);
    const [gpsLoadingDrop, setGpsLoadingDrop] = useState(false);

    // Load active zones from backend
    useEffect(() => {
        api.getZones().then(res => {
            if (res.success && Array.isArray(res.data) && res.data.length > 0) {
                setAvailableZones(res.data);
                const first = res.data[0];
                setActiveZone(first);
                setPickupAddress(prev => ({
                    ...prev,
                    city: prev.city || first.city,
                    area: prev.area || first.name,
                    coords: prev.coords || (first.centerCoordinates?.coordinates ? {
                        lat: first.centerCoordinates.coordinates[1],
                        lng: first.centerCoordinates.coordinates[0]
                    } : null)
                }));
                setDropAddress(prev => ({
                    ...prev,
                    city: prev.city || first.city,
                    area: prev.area || first.name
                }));
            }
        }).catch(err => console.error('Failed to load zones:', err));
    }, []);

    // Serviceability Verifier
    const verifyServiceability = useCallback(async (pCoords, dCoords) => {
        if (!pCoords) return;
        try {
            const res = await api.checkServiceable({
                pickupCoords: pCoords,
                dropCoords: dCoords,
                isPriority
            });
            if (res.success) {
                if (res.serviceable) {
                    setServiceCheck({
                        checked: true,
                        serviceable: true,
                        reason: '',
                        message: '',
                        zone: res.zone,
                        fareBreakdown: res.fareBreakdown,
                        distanceKm: res.distanceKm
                    });
                    if (res.zone) setActiveZone(res.zone);
                } else {
                    setServiceCheck({
                        checked: true,
                        serviceable: false,
                        reason: res.reason,
                        message: res.message
                    });
                }
            }
        } catch (err) {
            console.warn('Service check error:', err);
        }
    }, [isPriority]);

    // Handle subscribe to launch waitlist
    const handleSubscribeLaunch = async (e) => {
        e.preventDefault();
        if (!notifyEmail && !notifyPhone) return;
        setNotifySubmitting(true);
        try {
            await api.subscribeLaunchNotification({
                email: notifyEmail,
                phone: notifyPhone,
                city: pickupAddress.city || 'Requested Area',
                area: pickupAddress.area || pickupAddress.street || 'Requested Area',
                coordinates: pickupAddress.coords
            });
            setNotifySubscribed(true);
        } catch (err) {
            console.error('Launch notification failed:', err);
        } finally {
            setNotifySubmitting(false);
        }
    };

    // Server-Authoritative or Dynamic Zone Fare calculation
    const baseFare = serviceCheck.fareBreakdown ? serviceCheck.fareBreakdown.baseFare : (activeZone?.baseFare || 35);
    const distanceKm = serviceCheck.distanceKm || 4.2;
    const distanceCharge = serviceCheck.fareBreakdown ? serviceCheck.fareBreakdown.distanceCharge : Math.round(distanceKm * (activeZone?.perKmFare || 12));
    const platformFee = serviceCheck.fareBreakdown ? serviceCheck.fareBreakdown.platformFee : 5;
    const priorityFee = isPriority ? 25 : 0;
    const surgeMultiplier = serviceCheck.fareBreakdown ? (serviceCheck.fareBreakdown.surgeMultiplier || 1.0) : (activeZone?.surgeMultiplier || 1.0);
    const totalFare = serviceCheck.fareBreakdown 
        ? (serviceCheck.fareBreakdown.totalFare + (isPriority ? 25 : 0))
        : (Math.round((baseFare + distanceCharge + platformFee) * surgeMultiplier) + priorityFee);
    // Real GPS Auto-detect function
    const handleUseGPSLocation = (target) => {
        if (target === 'pickup')
            setGpsLoadingPickup(true);
        else
            setGpsLoadingDrop(true);
        if (!navigator.geolocation) {
            if (target === 'pickup')
                setGpsLoadingPickup(false);
            else
                setGpsLoadingDrop(false);
            return;
        }
        navigator.geolocation.getCurrentPosition(async (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
                const newCoords = { lat, lng };
                if (res.ok) {
                    const data = await res.json();
                    const road = data.address?.road || data.address?.suburb || 'Current Street';
                    const area = data.address?.neighbourhood || data.address?.suburb || data.address?.county || '';
                    const city = data.address?.city || data.address?.state_district || '';
                    if (target === 'pickup') {
                        setPickupAddress(prev => ({
                            ...prev,
                            street: `${road}${area ? ', ' + area : ''}`,
                            area: area || prev.area,
                            city: city || prev.city,
                            coords: newCoords
                        }));
                        verifyServiceability(newCoords, dropAddress.coords);
                    }
                    else {
                        setDropAddress(prev => ({
                            ...prev,
                            street: `${road}${area ? ', ' + area : ''}`,
                            area: area || prev.area,
                            city: city || prev.city,
                            coords: newCoords
                        }));
                        verifyServiceability(pickupAddress.coords, newCoords);
                    }
                }
                else {
                    if (target === 'pickup') {
                        setPickupAddress(prev => ({ ...prev, street: `Live GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, coords: newCoords }));
                        verifyServiceability(newCoords, dropAddress.coords);
                    }
                    else {
                        setDropAddress(prev => ({ ...prev, street: `Live GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, coords: newCoords }));
                        verifyServiceability(pickupAddress.coords, newCoords);
                    }
                }
            }
            catch {
                const fallbackCoords = { lat, lng };
                if (target === 'pickup') {
                    setPickupAddress(prev => ({ ...prev, street: `Live GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, coords: fallbackCoords }));
                    verifyServiceability(fallbackCoords, dropAddress.coords);
                }
                else {
                    setDropAddress(prev => ({ ...prev, street: `Live GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, coords: fallbackCoords }));
                    verifyServiceability(pickupAddress.coords, fallbackCoords);
                }
            }
            finally {
                if (target === 'pickup')
                    setGpsLoadingPickup(false);
                else
                    setGpsLoadingDrop(false);
            }
        }, () => {
            if (target === 'pickup')
                setGpsLoadingPickup(false);
            else
                setGpsLoadingDrop(false);
        }, { enableHighAccuracy: true, timeout: 8000 });
    };
    useEffect(() => {
        if (searchParams.get('direction') === 'RECEIVE') {
            setDirection('RECEIVE');
        }
    }, [searchParams]);
    // Quick recipient chip select
    const handleSelectRecipient = (recId) => {
        const selected = savedRecipients.find((r) => r.id === recId);
        if (selected) {
            if (direction === 'SEND') {
                setDropAddress({
                    street: selected.address,
                    area: selected.area,
                    city: selected.city,
                    landmark: '',
                    contactName: selected.name,
                    contactPhone: selected.phone,
                });
            }
            else {
                setPickupAddress({
                    street: selected.address,
                    area: selected.area,
                    city: selected.city,
                    landmark: '',
                    contactName: selected.name,
                    contactPhone: selected.phone,
                });
                setDropAddress({
                    street: '',
                    area: '',
                    city: '',
                    landmark: '',
                    contactName: currentUser?.fullName || currentUser?.username || 'Customer',
                    contactPhone: currentUser?.phone || '',
                });
            }
            setErrors({});
        }
    };
    const validate = () => {
        const newErrors = {};
        if (direction === 'SEND') {
            if (!pickupAddress.street.trim())
                newErrors.pickupStreet = 'Pickup street/building is required.';
            if (!pickupAddress.contactPhone.trim())
                newErrors.pickupPhone = 'Sender phone is required.';
            if (!dropAddress.street.trim())
                newErrors.dropStreet = 'Drop-off address is required.';
            if (!dropAddress.contactName.trim())
                newErrors.dropName = 'Recipient name is required.';
            if (!dropAddress.contactPhone.trim()) {
                newErrors.dropPhone = 'Recipient phone is required.';
            }
            else if (!/^[6-9]\d{9}$/.test(dropAddress.contactPhone.trim())) {
                newErrors.dropPhone = 'Enter a valid 10-digit Indian mobile number.';
            }
        }
        else {
            if (!pickupAddress.street.trim())
                newErrors.pickupStreet = 'Collection address is required.';
            if (!pickupAddress.contactName.trim())
                newErrors.pickupName = 'Collection contact person is required.';
            if (!pickupAddress.contactPhone.trim())
                newErrors.pickupPhone = 'Contact phone is required.';
            if (!dropAddress.street.trim())
                newErrors.dropStreet = 'Your delivery address is required.';
        }
        if (!itemDescription.trim()) {
            newErrors.itemDescription = 'Item description is required.';
        }
        if (timing === 'SCHEDULED' && !scheduledDate) {
            newErrors.scheduledDate = 'Please select a scheduled delivery date & time.';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        setTouched({
            pickupStreet: true,
            pickupPhone: true,
            pickupName: true,
            dropStreet: true,
            dropName: true,
            dropPhone: true,
            itemDescription: true,
            scheduledDate: true,
        });
        if (!validate())
            return;
        if (!serviceCheck.serviceable)
            return;
        // Navigate to checkout with state
        const chosenDriver = availableDrivers.find(d => d.id === selectedDriverId);
        navigate('/customer/checkout', {
            state: {
                bookingPayload: {
                    sourceType: 'CUSTOMER_PARCEL',
                    direction,
                    timing,
                    scheduledTime: timing === 'SCHEDULED' ? scheduledDate : undefined,
                    assignmentMode,
                    requestedAgentId: assignmentMode === 'SPECIFIC_DRIVER' ? selectedDriverId : undefined,
                    requestedAgentName: assignmentMode === 'SPECIFIC_DRIVER' ? chosenDriver?.fullName : undefined,
                    pickupAddress,
                    dropAddress,
                    itemDescription,
                    packageWeight,
                    isPriority,
                    zoneId: activeZone?._id || serviceCheck.zone?._id,
                    zoneName: activeZone?.name || serviceCheck.zone?.name,
                    distanceKm,
                    fare: {
                        base: baseFare,
                        distance: distanceCharge,
                        platformFee,
                        priorityFee,
                        surgeMultiplier,
                        total: totalFare,
                    },
                },
            },
        });
    };
    return (<div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 transition-colors">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {direction === 'SEND' ? 'Send a Parcel' : 'Request a Return Pickup'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          {direction === 'SEND'
            ? 'We pick up from your doorstep and deliver safely across the city in minutes.'
            : 'Rider collects an item from a store/friend and brings it directly to you.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Toggle Bar 1: Direction (Send vs Receive) */}
        <div className="bg-white dark:bg-[#1F222B] p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">
            Delivery Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => {
            setDirection('SEND');
            setDropAddress({ street: '', area: '', city: '', landmark: '', contactName: '', contactPhone: '' });
        }} className={`p-3.5 rounded-2xl flex items-center justify-center gap-2.5 font-bold text-xs sm:text-sm transition-all cursor-pointer ${direction === 'SEND'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#181B22] border border-slate-200 dark:border-[#2E3340]'}`}>
              <Send className="w-4 h-4"/>
              <span>I'm Sending a Parcel</span>
            </button>

            <button type="button" onClick={() => {
            setDirection('RECEIVE');
            setPickupAddress({ street: '', area: '', city: '', landmark: '', contactName: '', contactPhone: '' });
        }} className={`p-3.5 rounded-2xl flex items-center justify-center gap-2.5 font-bold text-xs sm:text-sm transition-all cursor-pointer ${direction === 'RECEIVE'
            ? 'bg-amber-500 text-white shadow-md'
            : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#181B22] border border-slate-200 dark:border-[#2E3340]'}`}>
              <RotateCcw className="w-4 h-4"/>
              <span>Return Pickup (Collect from someone)</span>
            </button>
          </div>
        </div>

        {/* Toggle Bar 2: Timing (Now vs Scheduled) */}
        <div className="bg-white dark:bg-[#1F222B] p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">
            Pickup Timing
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setTiming('NOW')} className={`p-3 rounded-2xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${timing === 'NOW'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#181B22] border border-slate-200 dark:border-[#2E3340]'}`}>
              <Zap className="w-4 h-4"/>
              <span>Send Now (Pickup in ~15 mins)</span>
            </button>

            <button type="button" onClick={() => setTiming('SCHEDULED')} className={`p-3 rounded-2xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${timing === 'SCHEDULED'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#181B22] border border-slate-200 dark:border-[#2E3340]'}`}>
              <Calendar className="w-4 h-4"/>
              <span>Schedule for Later</span>
            </button>
          </div>

          {timing === 'SCHEDULED' && (<div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#2E3340]">
              <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1.5">
                Select Pickup Date & Time Slot <span className="text-rose-500">*</span>
              </label>
              <input type="datetime-local" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="w-full sm:w-80 px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
              {touched.scheduledDate && errors.scheduledDate && (<p className="mt-1 text-xs text-rose-500 font-medium">⚠ {errors.scheduledDate}</p>)}
            </div>)}
        </div>

        {/* Saved Contacts Quick-Select Chips */}
        {savedRecipients.length > 0 && (<div className="bg-white dark:bg-[#1F222B] p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-500"/> Saved Contacts Quick-Select
              </span>
              <span className="text-[11px] text-slate-400">Click to autofill</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {savedRecipients.map((rec) => (<button key={rec.id} type="button" onClick={() => handleSelectRecipient(rec.id)} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 text-xs font-semibold border border-cyan-500/20 transition-colors cursor-pointer">
                  <User className="w-3 h-3 text-cyan-500"/>
                  <span>{rec.name}</span>
                  <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-normal">({rec.area})</span>
                </button>))}
            </div>
          </div>)}

        {/* Addresses Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pickup Address Card */}
          <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#2E3340]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold text-xs border border-cyan-500/30">
                  A
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {direction === 'SEND' ? 'Pickup Location (You)' : 'Collection From'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Rider will pick up here</p>
                </div>
              </div>

              <button type="button" onClick={() => handleUseGPSLocation('pickup')} disabled={gpsLoadingPickup} className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 text-[11px] font-bold border border-cyan-500/30 flex items-center gap-1 transition-colors cursor-pointer">
                <MapPin className="w-3 h-3 text-cyan-500"/>
                <span>{gpsLoadingPickup ? 'Detecting...' : '📍 Use Live GPS'}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                House / Building / Street <span className="text-rose-500">*</span>
              </label>
              <input type="text" value={pickupAddress.street} onChange={(e) => setPickupAddress({ ...pickupAddress, street: e.target.value })} placeholder="e.g. #104, 100ft Road" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-all ${touched.pickupStreet && errors.pickupStreet ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'}`}/>
              {touched.pickupStreet && errors.pickupStreet && (<p className="mt-1 text-xs text-rose-500">⚠ {errors.pickupStreet}</p>)}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Area / Locality</label>
                <input type="text" value={pickupAddress.area} onChange={(e) => setPickupAddress({ ...pickupAddress, area: e.target.value })} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">City</label>
                <input type="text" value={pickupAddress.city} onChange={(e) => setPickupAddress({ ...pickupAddress, city: e.target.value })} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Contact Name</label>
                <input type="text" value={pickupAddress.contactName} onChange={(e) => setPickupAddress({ ...pickupAddress, contactName: e.target.value })} placeholder="Sender name" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Contact Mobile <span className="text-rose-500">*</span>
                </label>
                <input type="tel" maxLength={10} value={pickupAddress.contactPhone} onChange={(e) => setPickupAddress({ ...pickupAddress, contactPhone: e.target.value.replace(/\D/g, '') })} placeholder="10-digit phone" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-all ${touched.pickupPhone && errors.pickupPhone ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'}`}/>
                {touched.pickupPhone && errors.pickupPhone && (<p className="mt-1 text-xs text-rose-500">⚠ {errors.pickupPhone}</p>)}
              </div>
            </div>
          </div>

          {/* Drop Address Card */}
          <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#2E3340]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs border border-emerald-500/30">
                  B
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {direction === 'SEND' ? 'Drop Location (Recipient)' : 'Delivery To (You)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Rider will deliver here</p>
                </div>
              </div>

              <button type="button" onClick={() => handleUseGPSLocation('drop')} disabled={gpsLoadingDrop} className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-500/30 flex items-center gap-1 transition-colors cursor-pointer">
                <MapPin className="w-3 h-3 text-emerald-500"/>
                <span>{gpsLoadingDrop ? 'Detecting...' : '📍 Use Live GPS'}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                House / Building / Street <span className="text-rose-500">*</span>
              </label>
              <input type="text" value={dropAddress.street} onChange={(e) => setDropAddress({ ...dropAddress, street: e.target.value })} placeholder="e.g. Flat 302, Sai Residency, 6th Cross" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-all ${touched.dropStreet && errors.dropStreet ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'}`}/>
              {touched.dropStreet && errors.dropStreet && (<p className="mt-1 text-xs text-rose-500">⚠ {errors.dropStreet}</p>)}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Area / Locality</label>
                <input type="text" value={dropAddress.area} onChange={(e) => setDropAddress({ ...dropAddress, area: e.target.value })} placeholder="e.g. Koramangala" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">City</label>
                <input type="text" value={dropAddress.city} onChange={(e) => setDropAddress({ ...dropAddress, city: e.target.value })} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"/>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Recipient Name <span className="text-rose-500">*</span>
                </label>
                <input type="text" value={dropAddress.contactName} onChange={(e) => setDropAddress({ ...dropAddress, contactName: e.target.value })} placeholder="Recipient name" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-all ${touched.dropName && errors.dropName ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'}`}/>
                {touched.dropName && errors.dropName && (<p className="mt-1 text-xs text-rose-500">⚠ {errors.dropName}</p>)}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Recipient Mobile <span className="text-rose-500">*</span>
                </label>
                <input type="tel" value={dropAddress.contactPhone} onChange={(e) => setDropAddress({ ...dropAddress, contactPhone: e.target.value.replace(/\D/g, '') })} placeholder="10-digit number" maxLength={10} className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-all ${touched.dropPhone && errors.dropPhone ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'}`}/>
                {touched.dropPhone && errors.dropPhone && (<p className="mt-1 text-xs text-rose-500">⚠ {errors.dropPhone}</p>)}
              </div>
            </div>
          </div>
        </div>

        {/* Item Details Card */}
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4 text-cyan-500"/> Item & Package Description
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              What are you sending? <span className="text-rose-500">*</span>
            </label>
            <input type="text" value={itemDescription} onChange={(e) => setItemDescription(e.target.value)} placeholder="e.g. Lunch box & keys, Urgent medicine prescription, Boutique dress parcel" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-all ${touched.itemDescription && errors.itemDescription ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'}`}/>
            {touched.itemDescription && errors.itemDescription && (<p className="mt-1 text-xs text-rose-500 font-medium">⚠ {errors.itemDescription}</p>)}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Approximate Weight</label>
              <select value={packageWeight} onChange={(e) => setPackageWeight(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
                <option>Up to 1 kg (Documents / Lunch)</option>
                <option>1 - 3 kg (Standard Box)</option>
                <option>3 - 7 kg (Medium Parcel)</option>
                <option>7 - 12 kg (Heavy Bag)</option>
              </select>
            </div>

            {/* Emergency / Priority Toggle */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <div>
                <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500"/>
                  Priority / Emergency Delivery
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  Medicines, urgent keys (+₹25 priority fee)
                </div>
              </div>
              <input type="checkbox" checked={isPriority} onChange={(e) => setIsPriority(e.target.checked)} className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"/>
            </div>
          </div>
        </div>

        {/* Driver Assignment Preference Card */}
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-5 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#2E3340]">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Bike className="w-4 h-4 text-cyan-500"/> Delivery Partner Assignment Preference
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose whether to auto-broadcast to the nearest rider or select a specific delivery partner.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800/40 shrink-0 self-start sm:self-auto">
              {availableDrivers.length} Online Drivers Nearby
            </span>
          </div>

          {/* Option Selection Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mode 1: Auto Broadcast */}
            <div onClick={() => setAssignmentMode('AUTO_BROADCAST')} className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${assignmentMode === 'AUTO_BROADCAST'
            ? 'border-cyan-500 bg-cyan-500/10 shadow-xs'
            : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#12141A]'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500 text-white flex items-center justify-center font-black text-xs shrink-0">
                    ⚡
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      Auto-Broadcast to Fleet
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded font-bold">Fastest</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      First available online driver within 3km accepts and gets dispatched.
                    </div>
                  </div>
                </div>
                <input type="radio" name="driverAssignMode" checked={assignmentMode === 'AUTO_BROADCAST'} onChange={() => setAssignmentMode('AUTO_BROADCAST')} className="w-4 h-4 accent-cyan-500 mt-1"/>
              </div>
            </div>

            {/* Mode 2: Specific Driver */}
            <div onClick={() => setAssignmentMode('SPECIFIC_DRIVER')} className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${assignmentMode === 'SPECIFIC_DRIVER'
            ? 'border-cyan-500 bg-cyan-500/10 shadow-xs'
            : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#12141A]'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-500 text-white flex items-center justify-center font-black text-xs shrink-0">
                    👤
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      Choose Specific Driver
                      <span className="text-[10px] bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 rounded font-bold">Custom</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Pick a verified delivery partner by rating, vehicle, and real-time distance.
                    </div>
                  </div>
                </div>
                <input type="radio" name="driverAssignMode" checked={assignmentMode === 'SPECIFIC_DRIVER'} onChange={() => setAssignmentMode('SPECIFIC_DRIVER')} className="w-4 h-4 accent-cyan-500 mt-1"/>
              </div>
            </div>
          </div>

          {/* Specific Driver Selection Grid (Visible when SPECIFIC_DRIVER is active) */}
          {assignmentMode === 'SPECIFIC_DRIVER' && (<div className="space-y-3 pt-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span>Select from Nearby Verified Drivers:</span>
                <span className="text-[11px] text-cyan-600 dark:text-cyan-400 lowercase font-normal">Click a driver card to select</span>
              </div>

              {availableDrivers.length === 0 ? (<div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mx-auto">
                    <Bike className="w-5 h-5"/>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    No individual delivery partners registered yet
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    Auto-Broadcast mode is active. Once placed, your dispatch will automatically broadcast to active fleet riders in real time.
                  </p>
                </div>) : (<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
                  {availableDrivers.map((driver) => {
                    const isSelected = selectedDriverId === driver.id;
                    return (<div key={driver.id} onClick={() => setSelectedDriverId(driver.id)} className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between gap-3 ${isSelected
                            ? 'border-cyan-500 bg-cyan-500/10 shadow-xs ring-1 ring-cyan-500/30'
                            : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#12141A]'}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <img src={driver.avatar} alt={driver.fullName} className="w-11 h-11 rounded-xl object-cover ring-2 ring-cyan-500/40"/>
                            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-[#1F222B] rounded-full"/>
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                {driver.fullName}
                              </div>
                              <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                ★ {driver.rating}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                              <Bike className="w-3 h-3 text-cyan-500 shrink-0"/>
                              <span>{driver.vehicleNo} ({driver.vehicleModel})</span>
                            </div>
                            <div className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-2 mt-0.5">
                              <span>📍 {driver.currentLocationArea}</span>
                              <span>•</span>
                              <span className="text-cyan-600 dark:text-cyan-400 font-semibold">{driver.distanceKm} km ({driver.etaMins}m ETA)</span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1.5">
                          <input type="radio" name="specificDriverId" checked={isSelected} onChange={() => setSelectedDriverId(driver.id)} className="w-4 h-4 accent-cyan-500 cursor-pointer"/>
                          <span className="text-[10px] text-slate-400 font-mono">+91 {driver.phone.slice(-4)}</span>
                        </div>
                      </div>);
                })}
                </div>)}
            </div>)}
        </div>

        {/* Out-of-Zone Launch Waitlist Banner */}
        {serviceCheck.checked && !serviceCheck.serviceable && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-3xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-rose-500 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>We're not delivering in this area yet!</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {serviceCheck.message || 'Pickup or drop coordinates are outside our active service hubs. We expand based on customer demand.'}
            </p>

            {notifySubscribed ? (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Thank you! We've added your details to the waitlist and will notify you as soon as Nearby launches in your locality.</span>
              </div>
            ) : (
              <div className="pt-2">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Get notified when Nearby launches here:
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    className="bg-white dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 flex-1 focus:outline-hidden focus:border-cyan-500"
                  />
                  <input
                    type="tel"
                    placeholder="Phone number"
                    value={notifyPhone}
                    onChange={(e) => setNotifyPhone(e.target.value)}
                    className="bg-white dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 sm:w-40 focus:outline-hidden focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={handleSubscribeLaunch}
                    disabled={notifySubmitting}
                    className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs shadow-md shadow-cyan-500/20 cursor-pointer disabled:opacity-50"
                  >
                    {notifySubmitting ? 'Subscribing...' : 'Notify Me'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Dynamic Fare Breakdown Card */}
        <div className="bg-[#12141A] text-white p-6 rounded-3xl shadow-lg border border-[#2E3340]">
          <div className="flex items-center justify-between pb-4 border-b border-[#2E3340]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Live Delivery Fare Breakdown</h3>
                {activeZone && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center gap-1">
                    <Navigation className="w-2.5 h-2.5" />
                    <span>{activeZone.name}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Server-authoritative zone pricing</p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-cyan-400 font-mono">{FORMAT_RUPEE(totalFare)}</span>
              <span className="text-[10px] text-slate-400 block">Total Fare</span>
            </div>
          </div>

          <div className="py-3 space-y-2 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Base Fare ({activeZone?.city || 'Zone'} Hub Base)</span>
              <span>{FORMAT_RUPEE(baseFare)}</span>
            </div>
            <div className="flex justify-between">
              <span>Distance Charge (~{distanceKm} km × ₹{activeZone?.perKmFare || 12}/km)</span>
              <span>{FORMAT_RUPEE(distanceCharge)}</span>
            </div>
            <div className="flex justify-between">
              <span>Platform & Rider Safety Fee</span>
              <span>{FORMAT_RUPEE(platformFee)}</span>
            </div>
            {surgeMultiplier > 1 && (
              <div className="flex justify-between text-amber-400 font-semibold">
                <span>⚡ Hyperlocal Zone Surge Multiplier ({surgeMultiplier}x)</span>
                <span>Applied</span>
              </div>
            )}
            {isPriority && (
              <div className="flex justify-between text-amber-400 font-semibold">
                <span>⚡ Priority / Emergency Express Dispatch</span>
                <span>+ {FORMAT_RUPEE(priorityFee)}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={serviceCheck.checked && !serviceCheck.serviceable}
            className={`w-full py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all mt-4 text-xs sm:text-sm ${
              serviceCheck.checked && !serviceCheck.serviceable
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                : 'bg-cyan-500 hover:bg-cyan-600 text-white shadow-cyan-glow cursor-pointer'
            }`}
          >
            <span>{serviceCheck.checked && !serviceCheck.serviceable ? 'Area Not Serviceable' : 'Proceed to Payment & Checkout'}</span>
            <ArrowRight className="w-4 h-4"/>
          </button>
        </div>
      </form>
    </div>);
};
