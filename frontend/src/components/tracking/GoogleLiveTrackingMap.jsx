import React, { useEffect, useRef, useState } from 'react';
import * as LModule from 'leaflet';
const L = (typeof window !== 'undefined' && window.L) ? window.L : LModule;
import { useTheme } from '../../context/ThemeContext';
import { calculateHaversineDistance, estimateETA, startDeviceGPSWatcher, stopDeviceGPSWatcher, generateRouteWaypoints, getZoneHubs } from '../../services/gpsTracking';
import { Crosshair, Zap, Layers, MapPin, Maximize2, Minimize2, Plus, Minus, Search, Navigation, Car, Loader2, X } from 'lucide-react';

export const SEARCH_HUBS = [];

export const GoogleLiveTrackingMap = ({ orderId, pickupArea = 'Pickup Point', dropArea = 'Destination Point', pickupCoords = null, dropCoords = null, status, isPriority, onLocationUpdate }) => {
    const { isDark } = useTheme();
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const riderMarkerRef = useRef(null);
    const searchPinMarkerRef = useRef(null);
    const accuracyCircleRef = useRef(null);
    const routePolylineRef = useRef(null);
    const baseTileLayerRef = useRef(null);
    const trafficTileLayerRef = useRef(null);
    // Map state
    const [selectedTileType, setSelectedTileType] = useState(isDark ? 'DARK_NIGHT' : 'GOOGLE_STREETS');
    const [showTraffic, setShowTraffic] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [mapHeight, setMapHeight] = useState('NORMAL');
    const [showLayerMenu, setShowLayerMenu] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [dynamicSearchResults, setDynamicSearchResults] = useState([]);
    // Live GPS state
    const [useRealDeviceGPS, setUseRealDeviceGPS] = useState(true);
    const [isGpsLocked, setIsGpsLocked] = useState(false);
    const [gpsConnecting, setGpsConnecting] = useState(true);
    const [zoneHubs, setZoneHubs] = useState([]);
    useEffect(() => {
        getZoneHubs().then(hubs => {
            const list = Object.values(hubs || {});
            setZoneHubs(list);
        }).catch(() => {});
    }, []);

    // Empty state if coordinates not provided
    if (!pickupCoords?.lat || !pickupCoords?.lng || !dropCoords?.lat || !dropCoords?.lng) {
        return (
            <div className="relative h-80 sm:h-96 w-full bg-slate-100 dark:bg-slate-900 rounded-3xl flex flex-col items-center justify-center p-6 text-center border border-slate-200 dark:border-slate-800 shadow-sm">
                <MapPin className="w-10 h-10 text-slate-400 dark:text-slate-500 mb-3 animate-bounce"/>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Location Coordinates Awaiting</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                    Map visualization will activate as soon as dispatch coordinates or service zone data are available.
                </p>
            </div>
        );
    }

    // Pre-calculated route waypoints
    const waypoints = useRef(generateRouteWaypoints(pickupCoords, dropCoords, 35));
    const [currentCoords, setCurrentCoords] = useState(waypoints.current[12] || {
        lat: (pickupCoords.lat + dropCoords.lat) / 2,
        lng: (pickupCoords.lng + dropCoords.lng) / 2,
        heading: 145,
        speed: 28.5,
        accuracy: 5,
        timestamp: Date.now()
    });
    const [speed, setSpeed] = useState(28.4);
    const [battery, setBattery] = useState(88);
    const distanceRemaining = calculateHaversineDistance(currentCoords.lat, currentCoords.lng, dropCoords.lat, dropCoords.lng);
    const etaMinutes = estimateETA(distanceRemaining, speed);
    const totalRouteDistance = calculateHaversineDistance(pickupCoords.lat, pickupCoords.lng, dropCoords.lat, dropCoords.lng);
    const progressPercent = Math.min(98, Math.max(5, Math.round(((totalRouteDistance - distanceRemaining) / (totalRouteDistance || 1)) * 100)));
    const getTileConfig = (type) => {
        switch (type) {
            case 'GOOGLE_STREETS':
                return {
                    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                    attribution: '&copy; Google Maps',
                    maxZoom: 20
                };
            case 'GOOGLE_SATELLITE':
                return {
                    url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                    attribution: '&copy; Google Satellite Imagery',
                    maxZoom: 20
                };
            case 'GOOGLE_HYBRID':
                return {
                    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                    attribution: '&copy; Google Hybrid Satellite',
                    maxZoom: 20
                };
            case 'GOOGLE_TERRAIN':
                return {
                    url: 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
                    attribution: '&copy; Google Terrain',
                    maxZoom: 20
                };
            case 'DARK_NIGHT':
            default:
                return {
                    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                    attribution: '&copy; Google Maps',
                    maxZoom: 20
                };
        }
    };
    useEffect(() => {
        if (!mapContainerRef.current)
            return;
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });
        const map = L.map(mapContainerRef.current, {
            center: [(pickupCoords.lat + dropCoords.lat) / 2, (pickupCoords.lng + dropCoords.lng) / 2],
            zoom: 13,
            zoomControl: false,
            scrollWheelZoom: true,
            doubleClickZoom: true,
            boxZoom: true,
            keyboard: true,
            dragging: true,
            inertia: true,
            inertiaDeceleration: 3000,
            inertiaMaxSpeed: 2000,
        });
        mapInstanceRef.current = map;
        const tileConf = getTileConfig(selectedTileType);
        const baseTiles = L.tileLayer(tileConf.url, {
            maxZoom: tileConf.maxZoom,
            attribution: tileConf.attribution
        }).addTo(map);
        baseTileLayerRef.current = baseTiles;
        if (showTraffic && selectedTileType !== 'DARK_NIGHT') {
            const trafficTiles = L.tileLayer('https://mt1.google.com/vt/lyrs=h,traffic&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                opacity: 0.85
            }).addTo(map);
            trafficTileLayerRef.current = trafficTiles;
        }
        // Pickup Pin
        const pickupIcon = L.divIcon({
            className: 'google-pickup-pin',
            html: `
        <div style="position: relative; width: 36px; height: 36px;">
          <div style="position: absolute; inset: 0; background: #06B6D4; opacity: 0.3; border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="position: absolute; inset: 2px; background: #06B6D4; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 13px; border: 3px solid white; box-shadow: 0 4px 14px rgba(6,182,212,0.6);">
            A
          </div>
        </div>
      `,
            iconSize: [36, 36],
            iconAnchor: [18, 18]
        });
        L.marker([pickupCoords.lat, pickupCoords.lng], { icon: pickupIcon })
            .addTo(map)
            .bindPopup(`<b>Pickup:</b> ${pickupArea}`);
        // Drop Pin
        const dropIcon = L.divIcon({
            className: 'google-drop-pin',
            html: `
        <div style="position: relative; width: 36px; height: 36px;">
          <div style="position: absolute; inset: 2px; background: #10B981; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 13px; border: 3px solid white; box-shadow: 0 4px 14px rgba(16,185,129,0.6);">
            B
          </div>
        </div>
      `,
            iconSize: [36, 36],
            iconAnchor: [18, 18]
        });
        L.marker([dropCoords.lat, dropCoords.lng], { icon: dropIcon })
            .addTo(map)
            .bindPopup(`<b>Drop:</b> ${dropArea}`);
        // Rider Marker
        const riderIcon = L.divIcon({
            className: 'google-rider-marker',
            html: `
        <div style="position: relative; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; inset: 0; background: #06B6D4; opacity: 0.25; border-radius: 50%; animation: pulse 2s infinite;"></div>
          <div style="width: 40px; height: 40px; background: #06B6D4; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; border: 3px solid white; box-shadow: 0 0 20px rgba(6,182,212,0.85); transform: rotate(${currentCoords.heading || 0}deg); transition: transform 0.4s ease;">
            🏍️
          </div>
        </div>
      `,
            iconSize: [48, 48],
            iconAnchor: [24, 24]
        });
        const riderMarker = L.marker([currentCoords.lat, currentCoords.lng], { icon: riderIcon })
            .addTo(map)
            .bindPopup(`<b>Live Delivery Fleet Partner</b><br>Speed: ${speed} km/h • ETA: ${etaMinutes}m`);
        riderMarkerRef.current = riderMarker;
        // Accuracy Circle
        const accuracyCircle = L.circle([currentCoords.lat, currentCoords.lng], {
            radius: currentCoords.accuracy || 20,
            color: '#06B6D4',
            fillColor: '#06B6D4',
            fillOpacity: 0.15,
            weight: 1.5
        }).addTo(map);
        accuracyCircleRef.current = accuracyCircle;
        // Route Polyline
        const routeCoords = waypoints.current.map((w) => [w.lat, w.lng]);
        const polyline = L.polyline(routeCoords, {
            color: '#06B6D4',
            weight: 6,
            opacity: 0.85,
            lineCap: 'round',
            lineJoin: 'round'
        }).addTo(map);
        routePolylineRef.current = polyline;
        // Route Dash Pattern on top
        L.polyline(routeCoords, {
            color: '#FFFFFF',
            weight: 2,
            opacity: 0.9,
            dashArray: '8, 12'
        }).addTo(map);
        const bounds = L.latLngBounds([
            [pickupCoords.lat, pickupCoords.lng],
            [dropCoords.lat, dropCoords.lng]
        ]);
        map.fitBounds(bounds, { padding: [50, 50] });
        return () => {
            map.remove();
        };
    }, []);
    useEffect(() => {
        if (!mapInstanceRef.current)
            return;
        if (baseTileLayerRef.current) {
            mapInstanceRef.current.removeLayer(baseTileLayerRef.current);
        }
        if (trafficTileLayerRef.current) {
            mapInstanceRef.current.removeLayer(trafficTileLayerRef.current);
        }
        const tileConf = getTileConfig(selectedTileType);
        const newBaseTiles = L.tileLayer(tileConf.url, {
            maxZoom: tileConf.maxZoom,
            attribution: tileConf.attribution
        }).addTo(mapInstanceRef.current);
        baseTileLayerRef.current = newBaseTiles;
        if (showTraffic && selectedTileType !== 'DARK_NIGHT') {
            const newTrafficTiles = L.tileLayer('https://mt1.google.com/vt/lyrs=h,traffic&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                opacity: 0.85
            }).addTo(mapInstanceRef.current);
            trafficTileLayerRef.current = newTrafficTiles;
        }
    }, [selectedTileType, showTraffic, isDark]);
    const updateMarkerPosition = (coords) => {
        if (!riderMarkerRef.current || !accuracyCircleRef.current || !mapInstanceRef.current)
            return;
        const newLatLng = L.latLng(coords.lat, coords.lng);
        riderMarkerRef.current.setLatLng(newLatLng);
        accuracyCircleRef.current.setLatLng(newLatLng);
        const el = riderMarkerRef.current.getElement()?.querySelector('div > div:nth-child(2)');
        if (el) {
            el.style.transform = `rotate(${coords.heading || 0}deg)`;
        }
        if (useRealDeviceGPS && isGpsLocked) {
            mapInstanceRef.current.panTo(newLatLng, { animate: true, duration: 1 });
        }
    };
    useEffect(() => {
        let watchId = null;
        if (useRealDeviceGPS) {
            setGpsConnecting(true);
            watchId = startDeviceGPSWatcher((coords) => {
                setCurrentCoords(coords);
                if (coords.speed)
                    setSpeed(coords.speed);
                updateMarkerPosition(coords);
                setIsGpsLocked(true);
                setGpsConnecting(false);
                onLocationUpdate?.(coords);
            }, (err) => {
                console.log('Google GPS auto-fallback to route stream:', err.message);
                setUseRealDeviceGPS(false);
                setGpsConnecting(false);
                setIsGpsLocked(false);
            });
        }
        else {
            setIsGpsLocked(false);
            setGpsConnecting(false);
        }
        return () => {
            if (watchId !== null) {
                stopDeviceGPSWatcher(watchId);
            }
        };
    }, [useRealDeviceGPS, onLocationUpdate]);
    useEffect(() => {
        if (useRealDeviceGPS && isGpsLocked)
            return;
        let index = 12;
        const interval = setInterval(() => {
            if (status === 'IN_TRANSIT' || status === 'ACCEPTED' || status === 'PICKED_UP') {
                index = (index + 1) % waypoints.current.length;
                const nextCoord = waypoints.current[index];
                setCurrentCoords(nextCoord);
                setSpeed(nextCoord.speed || 26.5);
                updateMarkerPosition(nextCoord);
                onLocationUpdate?.(nextCoord);
            }
        }, 2400);
        return () => clearInterval(interval);
    }, [useRealDeviceGPS, isGpsLocked, status]);
    const handleZoomIn = () => {
        mapInstanceRef.current?.zoomIn();
    };
    const handleZoomOut = () => {
        mapInstanceRef.current?.zoomOut();
    };
    const handleRecenter = () => {
        if (mapInstanceRef.current && currentCoords) {
            mapInstanceRef.current.flyTo([currentCoords.lat, currentCoords.lng], 16, {
                duration: 1.2,
                easeLinearity: 0.25
            });
        }
    };
    const handleFitRoute = () => {
        if (mapInstanceRef.current) {
            const bounds = L.latLngBounds([
                [pickupCoords.lat, pickupCoords.lng],
                [dropCoords.lat, dropCoords.lng],
                [currentCoords.lat, currentCoords.lng]
            ]);
            mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], animate: true });
        }
    };
    // Debounced live geocoding search
    useEffect(() => {
        if (!searchQuery || searchQuery.trim().length < 2) {
            setDynamicSearchResults([]);
            return;
        }
        const timer = setTimeout(async () => {
            const q = searchQuery.trim().toLowerCase();
            // Match local database first
            const localMatches = zoneHubs.filter(h => h.name?.toLowerCase().includes(q) || h.city?.toLowerCase().includes(q));
            if (localMatches.length >= 3) {
                setDynamicSearchResults(localMatches);
                return;
            }
            // Fetch live geocoded results from OpenStreetMap Nominatim
            try {
                setIsSearching(true);
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=4&addressdetails=1`);
                if (res.ok) {
                    const data = await res.json();
                    const apiList = data.map((item) => ({
                        name: item.display_name.split(',').slice(0, 3).join(','),
                        lat: parseFloat(item.lat),
                        lng: parseFloat(item.lon),
                        category: item.type ? item.type.toUpperCase() : 'SEARCH RESULT'
                    }));
                    const combined = [...localMatches];
                    apiList.forEach((al) => {
                        if (!combined.some(c => Math.abs(c.lat - al.lat) < 0.005 && Math.abs(c.lng - al.lng) < 0.005)) {
                            combined.push(al);
                        }
                    });
                    setDynamicSearchResults(combined.slice(0, 8));
                }
                else {
                    setDynamicSearchResults(localMatches);
                }
            }
            catch {
                setDynamicSearchResults(localMatches);
            }
            finally {
                setIsSearching(false);
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [searchQuery]);
    // Jump to specific Location via search & drop animated pinpoint
    const handleJumpToLocation = (hub) => {
        if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo([hub.lat, hub.lng], 16, { duration: 1.4 });
            setSearchQuery(hub.name.split(',')[0]);
            setShowSearchSuggestions(false);
            // Remove existing search pin if any
            if (searchPinMarkerRef.current) {
                searchPinMarkerRef.current.remove();
            }
            // Create high-visibility animated search pin
            const searchPinIcon = L.divIcon({
                className: 'search-pin-wrapper',
                html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translateY(-14px);">
            <div style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: white; padding: 4px 10px; border-radius: 9999px; font-weight: 800; font-size: 11px; box-shadow: 0 4px 14px rgba(6,182,212,0.6); border: 2px solid #ffffff; white-space: nowrap; margin-bottom: 2px;">
              📍 ${hub.name.split(',')[0]}
            </div>
            <div style="width: 14px; height: 14px; background: #06b6d4; border: 3px solid #ffffff; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.35);"></div>
          </div>
        `,
                iconSize: [36, 44],
                iconAnchor: [18, 44],
                popupAnchor: [0, -44]
            });
            const pinMarker = L.marker([hub.lat, hub.lng], { icon: searchPinIcon }).addTo(mapInstanceRef.current);
            pinMarker.bindPopup(`
        <div style="font-family: sans-serif; padding: 4px 6px; min-width: 160px;">
          <div style="font-weight: 800; font-size: 13px; color: #0f172a; margin-bottom: 3px;">📍 ${hub.name}</div>
          <div style="font-size: 11px; color: #0891b2; font-weight: 700; margin-bottom: 4px;">Lat: ${hub.lat.toFixed(4)}, Lng: ${hub.lng.toFixed(4)}</div>
          <div style="font-size: 10px; background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 4px; display: inline-block; font-weight: 600;">
            ${hub.category || 'Pinned Location'}
          </div>
        </div>
      `).openPopup();
            searchPinMarkerRef.current = pinMarker;
        }
    };
    // Submit Search on Enter or Click
    const handleSearchSubmit = async (e) => {
        if (e)
            e.preventDefault();
        if (!searchQuery.trim())
            return;
        const query = searchQuery.trim().toLowerCase();
        // 1. Check local list first
        const localMatch = zoneHubs.find(h => h.name?.toLowerCase().includes(query) || h.city?.toLowerCase().includes(query));
        if (localMatch) {
            handleJumpToLocation(localMatch);
            return;
        }
        // 2. If already in dynamic search results, take the top match
        if (dynamicSearchResults.length > 0) {
            handleJumpToLocation(dynamicSearchResults[0]);
            return;
        }
        // 3. Fallback direct geocode lookup
        try {
            setIsSearching(true);
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`);
            if (res.ok) {
                const data = await res.json();
                if (data && data.length > 0) {
                    handleJumpToLocation({
                        name: data[0].display_name.split(',').slice(0, 3).join(','),
                        lat: parseFloat(data[0].lat),
                        lng: parseFloat(data[0].lon),
                        category: 'GEOCODED RESULT'
                    });
                    return;
                }
            }
        }
        catch (err) {
            console.warn('Geocoding search failed:', err);
        }
        finally {
            setIsSearching(false);
        }
    };
    // Clear search input & pin
    const handleClearSearch = () => {
        setSearchQuery('');
        setShowSearchSuggestions(false);
        setDynamicSearchResults([]);
        if (searchPinMarkerRef.current) {
            searchPinMarkerRef.current.remove();
            searchPinMarkerRef.current = null;
        }
    };
    useEffect(() => {
        setTimeout(() => {
            mapInstanceRef.current?.invalidateSize();
        }, 300);
    }, [isFullscreen, mapHeight]);
    return (<div className={`relative w-full rounded-3xl overflow-hidden border border-slate-200 dark:border-[#2E3340] shadow-md transition-all duration-300 ${isFullscreen
            ? 'fixed inset-0 z-50 rounded-none h-screen w-screen border-none'
            : mapHeight === 'TALL'
                ? 'h-[620px]'
                : 'h-[440px] sm:h-[480px]'}`}>
      <div ref={mapContainerRef} className="w-full h-full z-0 cursor-grab active:cursor-grabbing"/>

      {/* Top Search Bar */}
      <div className="absolute top-4 left-4 z-20 max-w-sm sm:max-w-md w-[calc(100%-8rem)] sm:w-auto">
        <form onSubmit={handleSearchSubmit} className="relative bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200 dark:border-[#2E3340] p-1.5 flex items-center gap-2">
          {isSearching ? (<Loader2 className="w-4 h-4 text-cyan-500 ml-2.5 shrink-0 animate-spin"/>) : (<button type="submit" title="Search location" className="text-cyan-500 ml-2.5 shrink-0 hover:text-cyan-600 cursor-pointer">
              <Search className="w-4 h-4"/>
            </button>)}
          <input type="text" value={searchQuery} onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowSearchSuggestions(true);
        }} onFocus={() => setShowSearchSuggestions(true)} onKeyDown={(e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchSubmit();
            }
        }} placeholder="Search address, locality or landmark (Press Enter)..." className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none py-1 pr-2 font-medium"/>
          {searchQuery && (<button type="button" onClick={handleClearSearch} className="p-1 hover:bg-slate-100 dark:hover:bg-[#282C37] rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5"/>
            </button>)}
        </form>

        {showSearchSuggestions && (<div className="mt-1.5 bg-white dark:bg-[#1F222B] rounded-2xl shadow-xl border border-slate-200 dark:border-[#2E3340] overflow-hidden p-2 space-y-1 max-h-64 overflow-y-auto z-30">
            <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100 dark:border-[#2E3340] mb-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {searchQuery ? 'Search Suggestions:' : 'Popular City Hubs:'}
              </span>
              <button type="button" onClick={() => setShowSearchSuggestions(false)} className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                Close ✕
              </button>
            </div>

            {(dynamicSearchResults.length > 0
                ? dynamicSearchResults
                : zoneHubs.filter(h => !searchQuery || h.name?.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 8)).map((hub, idx) => (<button key={idx} type="button" onClick={() => handleJumpToLocation(hub)} className="w-full text-left px-3 py-2 rounded-xl hover:bg-cyan-500/10 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between transition-colors cursor-pointer group">
                <div className="flex items-center gap-2.5 truncate mr-2">
                  <div className="w-6 h-6 rounded-lg bg-cyan-500/10 flex items-center justify-center shrink-0 text-cyan-500 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                    <MapPin className="w-3.5 h-3.5"/>
                  </div>
                  <div className="truncate">
                    <div className="truncate font-bold text-slate-800 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                      {hub.name}
                    </div>
                    {hub.category && (<div className="text-[10px] text-slate-400 font-normal">
                        {hub.category}
                      </div>)}
                  </div>
                </div>
                <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono shrink-0 font-bold">Fly ➔</span>
              </button>))}
          </div>)}
      </div>

      {/* Top-Right Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <div className="relative">
          <button type="button" onClick={() => setShowLayerMenu(!showLayerMenu)} className="p-2.5 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 dark:hover:text-cyan-400 hover:border-cyan-500 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold" title="Google Maps Layer Switcher">
            <Layers className="w-4 h-4 text-cyan-500"/>
            <span className="hidden sm:inline">Layers</span>
          </button>

          {showLayerMenu && (<div className="absolute right-0 top-12 w-64 bg-white dark:bg-[#1F222B] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#2E3340] p-3 space-y-3 z-40">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#2E3340]">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  Google Map Type
                </span>
                <button onClick={() => setShowLayerMenu(false)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg cursor-pointer">
                  <X className="w-3.5 h-3.5"/>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                { id: 'GOOGLE_STREETS', label: 'Google Street', desc: 'Vector Roads', icon: '🗺️' },
                { id: 'GOOGLE_SATELLITE', label: 'Satellite', desc: 'Aerial Photos', icon: '🛰️' },
                { id: 'GOOGLE_HYBRID', label: 'Hybrid', desc: 'Sat + Labels', icon: '🏙️' },
                { id: 'GOOGLE_TERRAIN', label: 'Terrain', desc: 'Contours', icon: '⛰️' },
                { id: 'DARK_NIGHT', label: 'Charcoal Dark', desc: 'Night Theme', icon: '🌙' },
            ].map((item) => (<button key={item.id} type="button" onClick={() => {
                    setSelectedTileType(item.id);
                    setShowLayerMenu(false);
                }} className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${selectedTileType === item.id
                    ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-bold shadow-xs'
                    : 'border-slate-200 dark:border-[#2E3340] text-slate-600 dark:text-slate-300 hover:border-cyan-500'}`}>
                    <div className="text-base mb-1">{item.icon}</div>
                    <div className="text-xs font-bold leading-tight">{item.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                  </button>))}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-[#2E3340]">
                <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Car className="w-4 h-4 text-emerald-500"/>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Live Google Traffic
                    </span>
                  </div>
                  <input type="checkbox" checked={showTraffic} onChange={(e) => setShowTraffic(e.target.checked)} className="w-4 h-4 rounded text-cyan-500"/>
                </label>
              </div>
            </div>)}
        </div>

        {!isFullscreen && (<button type="button" onClick={() => setMapHeight(mapHeight === 'NORMAL' ? 'TALL' : 'NORMAL')} className="p-2.5 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 transition-all cursor-pointer" title={mapHeight === 'NORMAL' ? 'Expand Map Height' : 'Collapse Map Height'}>
            {mapHeight === 'NORMAL' ? <Plus className="w-4 h-4 text-cyan-500"/> : <Minus className="w-4 h-4 text-cyan-500"/>}
          </button>)}

        <button type="button" onClick={() => setIsFullscreen(!isFullscreen)} className="p-2.5 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 transition-all cursor-pointer" title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen Map'}>
          {isFullscreen ? <Minimize2 className="w-4 h-4 text-cyan-500"/> : <Maximize2 className="w-4 h-4 text-cyan-500"/>}
        </button>
      </div>

      {/* Floating Right Zoom & GPS Buttons */}
      <div className="absolute right-4 bottom-24 z-20 flex flex-col gap-2">
        <button type="button" onClick={handleRecenter} className="p-3 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 active:scale-95 transition-all cursor-pointer group" title="Re-center on Live Location">
          <Crosshair className="w-5 h-5 text-cyan-500 group-hover:rotate-45 transition-transform"/>
        </button>

        <button type="button" onClick={handleFitRoute} className="p-3 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 active:scale-95 transition-all cursor-pointer" title="Fit Entire Route">
          <Navigation className="w-5 h-5 text-cyan-500"/>
        </button>

        <div className="bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200 dark:border-[#2E3340] flex flex-col overflow-hidden">
          <button type="button" onClick={handleZoomIn} className="p-3 hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 hover:text-cyan-500 transition-colors cursor-pointer border-b border-slate-100 dark:border-[#2E3340]" title="Zoom In">
            <Plus className="w-4 h-4 font-bold"/>
          </button>
          <button type="button" onClick={handleZoomOut} className="p-3 hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 hover:text-cyan-500 transition-colors cursor-pointer" title="Zoom Out">
            <Minus className="w-4 h-4 font-bold"/>
          </button>
        </div>
      </div>

      {/* Bottom Telemetry HUD */}
      <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pointer-events-none">
        <div className="bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg border border-slate-200 dark:border-[#2E3340] flex items-center gap-3 pointer-events-auto">
          <div className={`w-3.5 h-3.5 rounded-full ${isGpsLocked ? 'bg-emerald-500' : 'bg-cyan-500'} animate-ping shrink-0`}/>
          <div>
            <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>Google Maps Engine</span>
              {isGpsLocked ? (<span className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-extrabold px-2 py-0.5 rounded-md border border-emerald-500/40">
                  ● Device GPS Locked
                </span>) : (<span className="bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 text-[9px] font-extrabold px-2 py-0.5 rounded-md border border-cyan-500/30">
                  ● Waypoint Stream
                </span>)}
              {showTraffic && (<span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md">
                  Traffic Live
                </span>)}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-[#E2E8F0] font-medium mt-0.5 flex items-center gap-2.5">
              <span>Speed: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{speed} km/h</strong></span>
              <span>•</span>
              <span>ETA: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{etaMinutes} mins ({distanceRemaining} km)</strong></span>
              <span>•</span>
              <span>Progress: <strong className="text-slate-900 dark:text-white font-mono">{progressPercent}%</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto self-end sm:self-auto">
          <div className="bg-white/90 dark:bg-[#12141A]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#2E3340] text-[10px] font-mono text-slate-600 dark:text-slate-400">
            📍 {currentCoords.lat.toFixed(4)}°N, {currentCoords.lng.toFixed(4)}°E
          </div>
          <div className="bg-white/90 dark:bg-[#1F222B]/90 backdrop-blur-md px-3 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-500"/>
            <span>Google Tiles 60FPS</span>
          </div>
        </div>
      </div>
    </div>);
};
