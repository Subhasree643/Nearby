import React, { useEffect, useRef, useState } from 'react';
import * as LModule from 'leaflet';
import { io } from 'socket.io-client';
import { api } from '../../services/api';
// Support both CDN global L and bundled package
const L = (typeof window !== 'undefined' && window.L) ? window.L : LModule;
import { useTheme } from '../../context/ThemeContext';
import { calculateHaversineDistance, estimateETA, generateRouteWaypoints, getZoneHubs } from '../../services/gpsTracking';
import { Crosshair, Zap, Layers, MapPin, Maximize2, Minimize2, Plus, Minus, Search, Navigation, Car, Loader2, X, LocateFixed } from 'lucide-react';

export const SEARCH_HUBS = [];

export const LeafletLiveMap = ({ orderId, pickupArea = 'Pickup Point', dropArea = 'Delivery Destination', pickupCoords = null, dropCoords = null, status, driverName, driverVehicle, driverRating = 4.9, driverPhone, driverAvatar, isPriority, onLocationUpdate, liveDriverCoords = null }) => {
    const { isDark } = useTheme();
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const riderMarkerRef = useRef(null);
    const searchPinMarkerRef = useRef(null);
    const accuracyCircleRef = useRef(null);
    const routePolylineRef = useRef(null);
    const baseTileLayerRef = useRef(null);
    const trafficTileLayerRef = useRef(null);
    // Map state - Default to high quality Google Maps Streets without watermark
    const [selectedTileType, setSelectedTileType] = useState('GOOGLE_STREETS');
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
    const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };
    const DEFAULT_DROP = { lat: 12.9352, lng: 77.6245 };

    const safePickup = (pickupCoords && typeof pickupCoords.lat === 'number' && typeof pickupCoords.lng === 'number' && !isNaN(pickupCoords.lat) && !isNaN(pickupCoords.lng))
        ? pickupCoords
        : DEFAULT_CENTER;

    const safeDrop = (dropCoords && typeof dropCoords.lat === 'number' && typeof dropCoords.lng === 'number' && !isNaN(dropCoords.lat) && !isNaN(dropCoords.lng))
        ? dropCoords
        : DEFAULT_DROP;

    const [isGpsLocked, setIsGpsLocked] = useState(false);
    const [gpsConnecting, setGpsConnecting] = useState(true);
    const [localPickup, setLocalPickup] = useState(safePickup);
    const [localDrop, setLocalDrop] = useState(safeDrop);
    const pickupMarkerRef = useRef(null);
    const dropMarkerRef = useRef(null);
    const routeDashPolylineRef = useRef(null);
    const hasReceivedLiveCoords = useRef(false);

    useEffect(() => {
        setLocalPickup(safePickup);
        setLocalDrop(safeDrop);
        if (pickupMarkerRef.current) {
            pickupMarkerRef.current.setLatLng([safePickup.lat, safePickup.lng]);
        }
        if (dropMarkerRef.current) {
            dropMarkerRef.current.setLatLng([safeDrop.lat, safeDrop.lng]);
        }
    }, [safePickup.lat, safePickup.lng, safeDrop.lat, safeDrop.lng]);

    // Live driver coordinate synchronization from parent
    useEffect(() => {
        if (liveDriverCoords && typeof liveDriverCoords.lat === 'number' && typeof liveDriverCoords.lng === 'number' && !isNaN(liveDriverCoords.lat) && !isNaN(liveDriverCoords.lng)) {
            const liveCoord = {
                lat: Number(liveDriverCoords.lat),
                lng: Number(liveDriverCoords.lng),
                speed: liveDriverCoords.speed !== undefined && !isNaN(Number(liveDriverCoords.speed)) ? Number(liveDriverCoords.speed) : speed,
                heading: liveDriverCoords.heading !== undefined && !isNaN(Number(liveDriverCoords.heading)) ? Number(liveDriverCoords.heading) : 0,
                accuracy: liveDriverCoords.accuracy !== undefined && !isNaN(Number(liveDriverCoords.accuracy)) ? Number(liveDriverCoords.accuracy) : 10,
                timestamp: Date.now()
            };
            setCurrentCoords(liveCoord);
            if (liveCoord.speed) setSpeed(liveCoord.speed);
            setIsGpsLocked(true);
            setGpsConnecting(false);
            updateMarkerPosition(liveCoord, true);
        }
    }, [liveDriverCoords?.lat, liveDriverCoords?.lng]);

    const [zoneHubs, setZoneHubs] = useState([]);
    useEffect(() => {
        getZoneHubs().then(hubs => {
            const list = Object.values(hubs || {});
            setZoneHubs(list);
        }).catch(() => {});
    }, []);

    // Pre-calculated route waypoints
    const waypoints = useRef(generateRouteWaypoints(safePickup, safeDrop, 35));
    const [currentCoords, setCurrentCoords] = useState(
      (liveDriverCoords && typeof liveDriverCoords.lat === 'number' && typeof liveDriverCoords.lng === 'number')
        ? {
            lat: Number(liveDriverCoords.lat),
            lng: Number(liveDriverCoords.lng),
            heading: Number(liveDriverCoords.heading || 0),
            speed: Number(liveDriverCoords.speed || 0),
            accuracy: Number(liveDriverCoords.accuracy || 10),
            timestamp: liveDriverCoords.timestamp || Date.now()
          }
        : null
    );
    const [speed, setSpeed] = useState(liveDriverCoords?.speed ? Number(liveDriverCoords.speed) : 0);
    const [battery, setBattery] = useState(90);
    const [lastUpdated, setLastUpdated] = useState(liveDriverCoords?.timestamp ? new Date(liveDriverCoords.timestamp) : null);
    const [isStale, setIsStale] = useState(false);

    // Stale GPS monitoring: mark as stale if no telemetry received for > 60 seconds
    useEffect(() => {
        const timer = setInterval(() => {
            if (lastUpdated) {
                const diffSec = Math.round((Date.now() - new Date(lastUpdated).getTime()) / 1000);
                setIsStale(diffSec > 60);
            }
        }, 5000);
        return () => clearInterval(timer);
    }, [lastUpdated]);

    const currentLat = currentCoords?.lat ?? safePickup.lat;
    const currentLng = currentCoords?.lng ?? safePickup.lng;
    const dropLat = localDrop?.lat ?? safeDrop.lat;
    const dropLng = localDrop?.lng ?? safeDrop.lng;
    const pickupLat = localPickup?.lat ?? safePickup.lat;
    const pickupLng = localPickup?.lng ?? safePickup.lng;

    const distanceRemaining = calculateHaversineDistance(currentLat, currentLng, dropLat, dropLng);
    const etaMinutes = estimateETA(distanceRemaining, speed);
    const totalRouteDistance = calculateHaversineDistance(pickupLat, pickupLng, dropLat, dropLng);
    const progressPercent = Math.min(98, Math.max(5, Math.round(((totalRouteDistance - distanceRemaining) / (totalRouteDistance || 1)) * 100)));
    // Get tile URL for current selected engine (100% Free & No watermark)
    const getTileConfig = (type) => {
        switch (type) {
            case 'GOOGLE_STREETS':
            case 'DARK_NIGHT':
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
            case 'OSM':
            default:
                return {
                    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
                    attribution: '&copy; OpenStreetMap contributors',
                    maxZoom: 19
                };
        }
    };
    // 1. Initialize Leaflet Map with Google Maps Gestures
    useEffect(() => {
        if (!mapContainerRef.current)
            return;
        // Fix default Leaflet icon paths
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });
        // Create Map with fluid Google Maps options
        const map = L.map(mapContainerRef.current, {
            center: [(safePickup.lat + safeDrop.lat) / 2, (safePickup.lng + safeDrop.lng) / 2],
            zoom: 14,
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
        // Add Base Tile Layer
        const tileConf = getTileConfig(selectedTileType);
        const baseTiles = L.tileLayer(tileConf.url, {
            maxZoom: tileConf.maxZoom,
            attribution: tileConf.attribution
        }).addTo(map);
        baseTileLayerRef.current = baseTiles;
        // Add Google Traffic Layer if active
        if (showTraffic) {
            const trafficTiles = L.tileLayer('https://mt1.google.com/vt/lyrs=h,traffic&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                opacity: 0.85
            }).addTo(map);
            trafficTileLayerRef.current = trafficTiles;
        }
        // Pickup Custom Pin (A) - Google Maps Style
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
        const pickupMarker = L.marker([safePickup.lat, safePickup.lng], { icon: pickupIcon })
            .addTo(map)
            .bindPopup(`
        <div style="font-family: inherit; padding: 4px;">
          <div style="font-size: 11px; font-weight: 800; color: #06B6D4; text-transform: uppercase;">Pickup Store / Sender</div>
          <div style="font-size: 13px; font-weight: 700; color: #0F172A; margin-top: 2px;">${pickupArea}</div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">Order Item Ready for Rider Collection</div>
        </div>
      `);
        pickupMarkerRef.current = pickupMarker;
        // Drop Custom Pin (B) - Google Maps Style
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
        const dropMarker = L.marker([safeDrop.lat, safeDrop.lng], { icon: dropIcon })
            .addTo(map)
            .bindPopup(`
        <div style="font-family: inherit; padding: 4px;">
          <div style="font-size: 11px; font-weight: 800; color: #10B981; text-transform: uppercase;">Delivery Destination</div>
          <div style="font-size: 13px; font-weight: 700; color: #0F172A; margin-top: 2px;">${dropArea}</div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">Estimated Arrival: ~${etaMinutes} Mins</div>
        </div>
      `);
        dropMarkerRef.current = dropMarker;
        // Only mount Rider marker and Accuracy circle if valid coordinates already exist
        if (currentCoords && typeof currentCoords.lat === 'number' && typeof currentCoords.lng === 'number') {
          const riderIcon = L.divIcon({
              className: 'google-rider-marker',
              html: `
          <div style="position: relative; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; inset: 0; background: #06B6D4; opacity: 0.35; border-radius: 50%; animation: ping 2s infinite;"></div>
            <div style="position: absolute; inset: 4px; background: rgba(6,182,212,0.2); border-radius: 50%;"></div>
            <div style="width: 40px; height: 40px; background: #06B6D4; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; border: 3px solid white; box-shadow: 0 0 22px rgba(6,182,212,0.9); transform: rotate(${currentCoords?.heading || 0}deg); transition: transform 0.3s ease;">
              🏍️
            </div>
          </div>
        `,
              iconSize: [50, 50],
              iconAnchor: [25, 25]
          });
          const activeDriverName = driverName || 'Assigned Delivery Partner';
          const activeDriverVehicle = driverVehicle || 'Verified 2-Wheeler Fleet';
          const riderMarker = L.marker([currentLat, currentLng], { icon: riderIcon })
              .addTo(map)
              .bindPopup(`
          <div style="font-family: inherit; padding: 6px; min-width: 180px;">
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <div style="font-size: 13px; font-weight: 800; color: #0F172A;">${activeDriverName}</div>
              <span style="background: #ECFDF5; color: #059669; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 6px;">★ ${driverRating}</span>
            </div>
            <div style="font-size: 11px; color: #06B6D4; font-weight: 700; margin-top: 3px;">Live Speed: ${speed} km/h • Heading: ${Math.round(currentCoords?.heading || 0)}°</div>
            <div style="font-size: 11px; color: #64748B; margin-top: 2px;">${activeDriverVehicle}</div>
          </div>
        `);
          riderMarkerRef.current = riderMarker;

          const accuracyCircle = L.circle([currentLat, currentLng], {
              radius: currentCoords?.accuracy || 20,
              color: '#06B6D4',
              fillColor: '#06B6D4',
              fillOpacity: 0.15,
              weight: 1.5
          }).addTo(map);
          accuracyCircleRef.current = accuracyCircle;
        }
        // Route Polyline (Glow + Dash)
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
        const dashPolyline = L.polyline(routeCoords, {
            color: '#FFFFFF',
            weight: 2,
            opacity: 0.9,
            dashArray: '8, 12'
        }).addTo(map);
        routeDashPolylineRef.current = dashPolyline;
        // Initial Zoom to fit bounds
        const bounds = L.latLngBounds([
            [safePickup.lat, safePickup.lng],
            [safeDrop.lat, safeDrop.lng]
        ]);
        map.fitBounds(bounds, { padding: [50, 50] });
        return () => {
            map.remove();
        };
    }, []);
    // Update Tile Layer when Layer Type changes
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
        if (showTraffic) {
            const newTrafficTiles = L.tileLayer('https://mt1.google.com/vt/lyrs=h,traffic&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                opacity: 0.85
            }).addTo(mapInstanceRef.current);
            trafficTileLayerRef.current = newTrafficTiles;
        }
    }, [selectedTileType, showTraffic]);
    // Update Rider Marker and Auto-Track on Coordinate Change
    const updateMarkerPosition = (coords, isLive = false) => {
        if (!mapInstanceRef.current || !coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number')
            return;
        const newLatLng = L.latLng(coords.lat, coords.lng);

        if (!riderMarkerRef.current) {
            const riderIcon = L.divIcon({
                className: 'google-rider-marker',
                html: `
            <div style="position: relative; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center;">
              <div style="position: absolute; inset: 0; background: #06B6D4; opacity: 0.35; border-radius: 50%; animation: ping 2s infinite;"></div>
              <div style="position: absolute; inset: 4px; background: rgba(6,182,212,0.2); border-radius: 50%;"></div>
              <div style="width: 40px; height: 40px; background: #06B6D4; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; border: 3px solid white; box-shadow: 0 0 22px rgba(6,182,212,0.9); transform: rotate(${coords.heading || 0}deg); transition: transform 0.3s ease;">
                🏍️
              </div>
            </div>
          `,
                iconSize: [50, 50],
                iconAnchor: [25, 25]
            });
            const activeDriverName = driverName || 'Assigned Delivery Partner';
            const activeDriverVehicle = driverVehicle || 'Verified 2-Wheeler Fleet';
            const riderMarker = L.marker(newLatLng, { icon: riderIcon })
                .addTo(mapInstanceRef.current)
                .bindPopup(`
            <div style="font-family: inherit; padding: 6px; min-width: 180px;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <div style="font-size: 13px; font-weight: 800; color: #0F172A;">${activeDriverName}</div>
                <span style="background: #ECFDF5; color: #059669; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 6px;">★ ${driverRating}</span>
              </div>
              <div style="font-size: 11px; color: #06B6D4; font-weight: 700; margin-top: 3px;">Live Speed: ${coords.speed || 0} km/h • Heading: ${Math.round(coords.heading || 0)}°</div>
              <div style="font-size: 11px; color: #64748B; margin-top: 2px;">${activeDriverVehicle}</div>
            </div>
          `);
            riderMarkerRef.current = riderMarker;

            const accuracyCircle = L.circle(newLatLng, {
                radius: coords.accuracy || 20,
                color: '#06B6D4',
                fillColor: '#06B6D4',
                fillOpacity: 0.15,
                weight: 1.5
            }).addTo(mapInstanceRef.current);
            accuracyCircleRef.current = accuracyCircle;
        } else {
            riderMarkerRef.current.setLatLng(newLatLng);
            if (accuracyCircleRef.current) {
                accuracyCircleRef.current.setLatLng(newLatLng);
                if (coords.accuracy) {
                    accuracyCircleRef.current.setRadius(coords.accuracy);
                }
            }
            // Update marker bearing rotation
            const el = riderMarkerRef.current.getElement()?.querySelector('div > div:nth-child(3)');
            if (el) {
                el.style.transform = `rotate(${coords.heading || 0}deg)`;
            }
        }

        setLastUpdated(new Date());
        setIsStale(false);

        // Dynamic Live Map Tracking: Auto-Center / Pan to Rider's EXACT Location
        if (isLive) {
            if (!hasReceivedLiveCoords.current) {
                hasReceivedLiveCoords.current = true;
                // First lock: fly smoothly to the driver's real coordinates
                mapInstanceRef.current.flyTo([coords.lat, coords.lng], 16, {
                    duration: 1.5,
                    easeLinearity: 0.25
                });
            }
            else {
                // Subsequent updates: smooth pan
                mapInstanceRef.current.panTo([coords.lat, coords.lng], { animate: true });
            }
            // Dynamically connect route polyline from Rider's actual live position to destination
            if (routePolylineRef.current && routeDashPolylineRef.current) {
                const liveRoute = [
                    [coords?.lat ?? safePickup.lat, coords?.lng ?? safePickup.lng],
                    [localDrop?.lat ?? safeDrop.lat, localDrop?.lng ?? safeDrop.lng]
                ];
                routePolylineRef.current.setLatLngs(liveRoute);
                routeDashPolylineRef.current.setLatLngs(liveRoute);
            }
        }
    };
    // Sync rider popup info when driver details or status change
    useEffect(() => {
        if (riderMarkerRef.current) {
            const isOrderPlaced = status === 'PLACED';
            const activeDriverName = driverName || 'Assigned Delivery Partner';
            const activeDriverVehicle = driverVehicle || 'Verified 2-Wheeler Fleet';
            const activePhone = driverPhone ? `• 📞 +91 ${driverPhone}` : '';
            riderMarkerRef.current.setPopupContent(`
        <div style="font-family: inherit; padding: 6px; min-width: 180px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div style="font-size: 13px; font-weight: 800; color: #0F172A;">${isOrderPlaced ? '📡 Searching Fleet...' : activeDriverName}</div>
            <span style="background: #ECFDF5; color: #059669; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 6px;">★ ${driverRating}</span>
          </div>
          <div style="font-size: 11px; color: #06B6D4; font-weight: 700; margin-top: 3px;">
            ${isOrderPlaced ? 'Awaiting Dispatch Acceptance' : `Live Speed: ${Math.round(speed)} km/h • Heading: ${Math.round(currentCoords?.heading || 0)}°`}
          </div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">
            ${isOrderPlaced ? 'Nearby Verified Rider' : activeDriverVehicle} ${activePhone}
          </div>
        </div>
      `);
        }
    }, [status, driverName, driverPhone, driverVehicle, driverRating, speed, currentCoords?.heading]);
    // 2. Real-Time Delivery Partner Location Tracking (Live GPS Socket.IO + REST Fallback)
    useEffect(() => {
        // Do not stream location if delivery is completed or cancelled
        if (status === 'DELIVERED' || status === 'CANCELLED') {
            return;
        }

        let socket = null;
        let pollInterval = null;
        const handleIncomingCoord = (loc) => {
            const lat = loc.latitude !== undefined ? Number(loc.latitude) : loc.lat !== undefined ? Number(loc.lat) : undefined;
            const lng = loc.longitude !== undefined ? Number(loc.longitude) : loc.lng !== undefined ? Number(loc.lng) : undefined;
            if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
                const liveCoord = {
                    lat,
                    lng,
                    speed: loc.speed !== undefined && !isNaN(Number(loc.speed)) ? Number(loc.speed) : 0,
                    heading: loc.heading !== undefined && !isNaN(Number(loc.heading)) ? Number(loc.heading) : 0,
                    accuracy: loc.accuracy !== undefined && !isNaN(Number(loc.accuracy)) ? Number(loc.accuracy) : 10,
                    timestamp: loc.timestamp ? new Date(loc.timestamp).getTime() : Date.now()
                };
                setCurrentCoords(liveCoord);
                setSpeed(liveCoord.speed);
                setIsGpsLocked(true);
                setGpsConnecting(false);
                setLastUpdated(new Date(liveCoord.timestamp));
                setIsStale(false);
                updateMarkerPosition(liveCoord, true);
                onLocationUpdate?.(liveCoord);
            }
        };
        try {
            const socketHost = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'http://localhost:5000';
            const token = localStorage.getItem('token') || localStorage.getItem('auth_token') || localStorage.getItem('nearby_access_token');
            socket = io(socketHost, {
                auth: { token },
                transports: ['websocket', 'polling']
            });
            socket.emit('join_order', orderId);
            socket.on('location_changed', (payload) => {
                handleIncomingCoord(payload);
            });
            socket.on(`location_${orderId}`, (payload) => {
                handleIncomingCoord(payload);
            });
            socket.on('location_stream', (payload) => {
                if (payload && payload.orderId === orderId) {
                    handleIncomingCoord(payload);
                }
            });
        }
        catch (e) {
            console.warn('Live tracking socket note:', e);
        }
        // High-frequency REST polling fallback
        const pollLocationFromAPI = async () => {
            try {
                const res = await api.getOrderLocation(orderId);
                if (res?.success && res.data) {
                    handleIncomingCoord(res.data);
                }
            }
            catch (err) {
                if (err?.status === 403 || err?.status === 404 || err?.message?.includes('403') || err?.message?.includes('404')) {
                    if (pollInterval) {
                        clearInterval(pollInterval);
                        pollInterval = null;
                    }
                }
            }
        };
        // Immediate poll upon mount
        pollLocationFromAPI();
        pollInterval = setInterval(pollLocationFromAPI, 3000);
        return () => {
            if (socket) {
                socket.emit('leave_order', orderId);
                socket.disconnect();
            }
            if (pollInterval)
                clearInterval(pollInterval);
        };
    }, [orderId, localDrop, onLocationUpdate, status]);
    // Google Maps Zoom Control actions
    const handleZoomIn = () => {
        mapInstanceRef.current?.zoomIn();
    };
    const handleZoomOut = () => {
        mapInstanceRef.current?.zoomOut();
    };
    // Re-center on live rider/GPS location
    const handleRecenter = () => {
        if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo([currentLat, currentLng], 16, {
                duration: 1.2,
                easeLinearity: 0.25
            });
        }
    };
    // Fit whole route (Pickup to Drop)
    const handleFitRoute = () => {
        if (mapInstanceRef.current) {
            const bounds = L.latLngBounds([
                [safePickup.lat, safePickup.lng],
                [safeDrop.lat, safeDrop.lng],
                [currentLat, currentLng]
            ]);
            mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], animate: true });
        }
    };
    // Sync Real Device GPS Location Directly
    const [isSyncingGps, setIsSyncingGps] = useState(false);
    const handleSyncRealDeviceGPS = () => {
        if (!('geolocation' in navigator)) {
            alert('Geolocation is not supported by your browser.');
            return;
        }
        setIsSyncingGps(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setIsSyncingGps(false);
                const live = {
                    lat: Number(pos.coords.latitude.toFixed(6)),
                    lng: Number(pos.coords.longitude.toFixed(6)),
                    speed: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 24,
                    heading: pos.coords.heading || 0,
                    accuracy: pos.coords.accuracy || 10,
                    timestamp: Date.now()
                };
                setCurrentCoords(live);
                setIsGpsLocked(true);
                setGpsConnecting(false);
                updateMarkerPosition(live, true);
                if (mapInstanceRef.current) {
                    mapInstanceRef.current.flyTo([live.lat, live.lng], 16, { duration: 1.5 });
                }
            },
            (err) => {
                setIsSyncingGps(false);
                console.warn('Real device GPS notice:', err);
                alert('GPS location permission denied or unavailable. Please enable browser location permissions.');
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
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
            // If local matches are sufficient, use them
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
    // Invalidate map size whenever fullscreen or tall height toggles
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
      {/* Real Interactive Leaflet Container with Google Tiles */}
      <div ref={mapContainerRef} className="w-full h-full z-0 cursor-grab active:cursor-grabbing"/>

      {/* ---------------------------------------------------- */}
      {/* 1. Top Google Maps Search Bar & Quick Location Chips */}
      {/* ---------------------------------------------------- */}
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

        {/* Search Suggestions Dropdown */}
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

      {/* ---------------------------------------------------- */}
      {/* 2. Top-Right Google Maps Controls & Layer Switcher   */}
      {/* ---------------------------------------------------- */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {/* Layer Selector Trigger Button */}
        <div className="relative">
          <button type="button" onClick={() => setShowLayerMenu(!showLayerMenu)} className="p-2.5 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 dark:hover:text-cyan-400 hover:border-cyan-500 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold" title="Google Maps Layer Switcher (Satellite, Street, Terrain, Traffic)">
            <Layers className="w-4 h-4 text-cyan-500"/>
            <span className="hidden sm:inline">Layers</span>
          </button>

          {/* Layer Selector Popover Menu */}
          {showLayerMenu && (<div className="absolute right-0 top-12 w-64 bg-white dark:bg-[#1F222B] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#2E3340] p-3 space-y-3 z-40">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#2E3340]">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  Map View Style
                </span>
                <button onClick={() => setShowLayerMenu(false)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg cursor-pointer">
                  <X className="w-3.5 h-3.5"/>
                </button>
              </div>

              {/* Layer Thumbnail Grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                { id: 'GOOGLE_STREETS', label: 'Google Street', desc: 'Vector Roads', icon: '🗺️' },
                { id: 'GOOGLE_SATELLITE', label: 'Satellite', desc: 'Aerial Photos', icon: '🛰️' },
                { id: 'GOOGLE_HYBRID', label: 'Hybrid', desc: 'Sat + Labels', icon: '🏙️' },
                { id: 'GOOGLE_TERRAIN', label: 'Terrain', desc: 'Contours', icon: '⛰️' },
                { id: 'DARK_NIGHT', label: 'Charcoal Dark', desc: 'Night Theme', icon: '🌙' },
                { id: 'OSM', label: 'OpenStreetMap', desc: 'Standard', icon: '🌐' },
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

              {/* Traffic Overlay Checkbox */}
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

        {/* Map Height Toggle */}
        {!isFullscreen && (<button type="button" onClick={() => setMapHeight(mapHeight === 'NORMAL' ? 'TALL' : 'NORMAL')} className="p-2.5 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 transition-all cursor-pointer" title={mapHeight === 'NORMAL' ? 'Expand Map Height' : 'Collapse Map Height'}>
            {mapHeight === 'NORMAL' ? <Plus className="w-4 h-4 text-cyan-500"/> : <Minus className="w-4 h-4 text-cyan-500"/>}
          </button>)}

        {/* Fullscreen Expansion Button */}
        <button type="button" onClick={() => setIsFullscreen(!isFullscreen)} className="p-2.5 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 transition-all cursor-pointer" title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen Map'}>
          {isFullscreen ? <Minimize2 className="w-4 h-4 text-cyan-500"/> : <Maximize2 className="w-4 h-4 text-cyan-500"/>}
        </button>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 3. Floating Right-Side Google Maps Zoom & GPS Crosshair */}
      {/* ---------------------------------------------------- */}
      <div className="absolute right-4 bottom-24 z-20 flex flex-col gap-2">
        {/* GPS Locate Me (FlyTo) Button */}
        <button type="button" onClick={handleRecenter} className="p-3 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 active:scale-95 transition-all cursor-pointer group" title="Re-center on Live Location">
          <Crosshair className="w-5 h-5 text-cyan-500 group-hover:rotate-45 transition-transform"/>
        </button>

        {/* Fit Entire Route Button */}
        <button type="button" onClick={handleFitRoute} className="p-3 rounded-2xl bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 hover:text-cyan-500 hover:border-cyan-500 active:scale-95 transition-all cursor-pointer" title="View Entire Route from Pickup to Drop">
          <Navigation className="w-5 h-5 text-cyan-500"/>
        </button>

        {/* Floating Zoom Controls (+ / -) */}
        <div className="bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200 dark:border-[#2E3340] flex flex-col overflow-hidden">
          <button type="button" onClick={handleZoomIn} className="p-3 hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 hover:text-cyan-500 transition-colors cursor-pointer border-b border-slate-100 dark:border-[#2E3340]" title="Zoom In">
            <Plus className="w-4 h-4 font-bold"/>
          </button>
          <button type="button" onClick={handleZoomOut} className="p-3 hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 hover:text-cyan-500 transition-colors cursor-pointer" title="Zoom Out">
            <Minus className="w-4 h-4 font-bold"/>
          </button>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 4. Bottom Google Maps Live Telemetry HUD Bar         */}
      {/* ---------------------------------------------------- */}
      <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pointer-events-none">
        {/* Left Telemetry Card */}
        {!currentCoords || !isGpsLocked ? (
          <div className="bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg border border-amber-300 dark:border-amber-600/40 flex items-center gap-3 pointer-events-auto">
            <div className="w-3.5 h-3.5 rounded-full bg-amber-500 animate-pulse shrink-0"/>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                <span>{driverName ? `${driverName} Assigned` : 'Awaiting Delivery Partner'}</span>
                <span className="bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9px] font-extrabold px-2 py-0.5 rounded-md border border-amber-500/30">
                  ⏳ Waiting for agent GPS signal
                </span>
                {driverPhone && (
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md border border-emerald-500/20">
                    📞 +91 {driverPhone}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                Pickup: <strong>{pickupArea}</strong> → Drop: <strong>{dropArea}</strong> • Live map marker will appear upon departure
              </div>
            </div>
          </div>
        ) : isStale ? (
          <div className="bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg border border-amber-400 dark:border-amber-500 flex items-center gap-3 pointer-events-auto">
            <div className="w-3.5 h-3.5 rounded-full bg-amber-500 shrink-0"/>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                <span>{driverName || 'Delivery Partner'}</span>
                <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold px-2 py-0.5 rounded-md border border-amber-500/40">
                  ⚠️ GPS Signal Delayed ({lastUpdated ? `${Math.round((Date.now() - new Date(lastUpdated).getTime()) / 1000)}s ago` : 'Stale'})
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-[#E2E8F0] font-medium mt-0.5 flex items-center gap-2.5 flex-wrap">
                <span>Last Speed: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{speed} km/h</strong></span>
                <span>•</span>
                <span>Est. Remaining: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{etaMinutes} mins ({distanceRemaining} km)</strong></span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg border border-slate-200 dark:border-[#2E3340] flex items-center gap-3 pointer-events-auto">
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping shrink-0"/>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                <span>{driverName || 'Verified Delivery Partner'}</span>
                <span className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[9px] font-extrabold px-2 py-0.5 rounded-md border border-emerald-500/30">
                  ● Live GPS Active
                </span>
                {driverPhone && (
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md border border-emerald-500/20">
                    📞 +91 {driverPhone}
                  </span>
                )}
                {lastUpdated && (
                  <span className="text-[9px] text-slate-400 font-mono">
                    Updated {Math.max(1, Math.round((Date.now() - new Date(lastUpdated).getTime()) / 1000))}s ago
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-[#E2E8F0] font-medium mt-0.5 flex items-center gap-2.5 flex-wrap">
                <span>Speed: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{speed} km/h</strong></span>
                <span>•</span>
                <span>ETA: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{etaMinutes} mins ({distanceRemaining} km)</strong></span>
                <span>•</span>
                <span>Progress: <strong className="text-slate-900 dark:text-white font-mono">{progressPercent}%</strong></span>
              </div>
            </div>
          </div>
        )}

        {/* Right Status Tags */}
        <div className="flex items-center gap-2 pointer-events-auto self-end sm:self-auto">
          {currentCoords ? (
            <div className="bg-white/90 dark:bg-[#12141A]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#2E3340] text-[10px] font-mono text-slate-600 dark:text-slate-400">
              📍 {currentLat.toFixed(4)}°N, {currentLng.toFixed(4)}°E
            </div>
          ) : (
            <div className="bg-white/90 dark:bg-[#12141A]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#2E3340] text-[10px] font-mono text-slate-400">
              📍 GPS Standby
            </div>
          )}
          <div className="bg-white/90 dark:bg-[#1F222B]/90 backdrop-blur-md px-3 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-500"/>
            <span>Google Tiles 60FPS</span>
          </div>
        </div>
      </div>
    </div>);
};
