import React, { useEffect, useRef, useState } from 'react';
import * as LModule from 'leaflet';
import { useTheme } from '../../context/ThemeContext';
import { MapPin, Navigation, Maximize2, Minimize2, ZoomIn, ZoomOut, Compass, LocateFixed, Eye } from 'lucide-react';

const L = (typeof window !== 'undefined' && window.L) ? window.L : LModule;

export const ZoneCoverageMap = ({ zones = [], activeZoneId = null, onSelectZone }) => {
  const { isDark } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeCityFilter, setActiveCityFilter] = useState('ALL');

  // Filter zones by active city
  const filteredZones = activeCityFilter === 'ALL'
    ? (zones || [])
    : (zones || []).filter(z => (z?.city || '').toLowerCase() === (activeCityFilter || '').toLowerCase());

  // Distinct cities with active zones
  const availableCities = Array.from(new Set((zones || []).map(z => z?.city).filter(Boolean)));

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Default center around South India / Tirunelveli or general India
      const map = L.map(mapContainerRef.current, {
        center: [8.7286, 77.7274], // Default to Tirunelveli
        zoom: 12,
        zoomControl: false,
        attributionControl: false
      });

      // Google Maps Streets / OpenStreetMap Tile Layer
      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
        : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

      L.tileLayer(tileUrl, {
        maxZoom: 19,
        subdomains: isDark ? 'abcd' : []
      }).addTo(map);

      mapInstanceRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isDark]);

  // Render Circles & Markers for Zones
  useEffect(() => {
    if (!mapInstanceRef.current || !layerGroupRef.current) return;

    const layerGroup = layerGroupRef.current;
    layerGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    filteredZones.forEach((z) => {
      const lat = z.centerCoords?.lat ?? z.center?.coordinates?.[1] ?? z.lat;
      const lng = z.centerCoords?.lng ?? z.center?.coordinates?.[0] ?? z.lng;

      if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;

      bounds.extend([lat, lng]);

      const isTirunelveli = (z.city || '').toLowerCase().includes('tirunelveli');
      const isSelected = activeZoneId && (z._id === activeZoneId || z.id === activeZoneId);

      // Circle Color
      const circleColor = !z.isActive 
        ? '#64748b' 
        : isTirunelveli 
          ? '#06b6d4' 
          : '#10b981';

      // 1. Draw Operational Radius Circle
      const circle = L.circle([lat, lng], {
        radius: (z.radiusKm || 10) * 1000,
        color: circleColor,
        fillColor: circleColor,
        fillOpacity: isSelected ? 0.28 : 0.14,
        weight: isSelected ? 3 : 2,
        dashArray: z.isActive ? null : '4, 6'
      });

      // 2. Custom HTML Marker
      const customIcon = L.divIcon({
        className: 'custom-zone-marker',
        html: `
          <div style="
            background: ${circleColor};
            color: #ffffff;
            padding: 4px 8px;
            border-radius: 9999px;
            font-size: 10px;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 4px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.3);
            border: 2px solid #ffffff;
            white-space: nowrap;
            transform: translate(-50%, -50%);
          ">
            <span>📍</span>
            <span>${z.name}</span>
          </div>
        `,
        iconSize: [0, 0]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      // 3. Popup Details
      const popupContent = `
        <div style="font-family: inherit; font-size: 12px; min-width: 180px; padding: 4px;">
          <div style="font-weight: 800; font-size: 13px; color: ${circleColor}; margin-bottom: 2px;">
            ${z.name}
          </div>
          <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">
            🏙️ <strong>${z.city}</strong> • ${z.code || 'ZONE'}
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 10px; background: rgba(0,0,0,0.04); padding: 6px; border-radius: 8px;">
            <div><strong>Radius:</strong> ${z.radiusKm || 10} km</div>
            <div><strong>Max Dist:</strong> ${z.maxDeliveryKm || 15} km</div>
            <div><strong>Base Fare:</strong> ₹${z.baseFare || 35}</div>
            <div><strong>Per KM:</strong> ₹${z.perKmFare || 10}/km</div>
          </div>
          <div style="margin-top: 6px; font-weight: 700; font-size: 10px; color: ${z.isActive ? '#10b981' : '#f43f5e'};">
            ● ${z.isActive ? 'ACTIVE & DELIVERING' : 'OFFLINE'}
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);

      circle.on('click', () => {
        marker.openPopup();
        if (onSelectZone) onSelectZone(z);
      });

      marker.on('click', () => {
        if (onSelectZone) onSelectZone(z);
      });

      circle.addTo(layerGroup);
      marker.addTo(layerGroup);
    });

    // Auto-fit if bounds valid
    if (bounds.isValid() && filteredZones.length > 0) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [filteredZones, activeZoneId, onSelectZone]);

  // Jump to Tirunelveli directly
  const handleFocusTirunelveli = () => {
    setActiveCityFilter('Tirunelveli');
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([8.7286, 77.7274], 12.5, { duration: 1.2 });
    }
  };

  // Zoom controls
  const handleZoomIn = () => mapInstanceRef.current && mapInstanceRef.current.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current && mapInstanceRef.current.zoomOut();

  return (
    <div className={`relative rounded-3xl overflow-hidden border border-slate-200 dark:border-[#2E3340] shadow-md transition-all ${
      isFullscreen ? 'fixed inset-4 z-50 bg-white dark:bg-[#12141A]' : 'h-80 sm:h-96 w-full'
    }`}>
      {/* Map Header & Floating City Filters */}
      <div className="absolute top-3 left-3 right-3 z-400 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* City Filter Pills */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/95 dark:bg-[#1A1D24]/95 backdrop-blur-md border border-slate-200 dark:border-[#2E3340] shadow-lg pointer-events-auto overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveCityFilter('ALL')}
            className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              activeCityFilter === 'ALL'
                ? 'bg-cyan-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#282C37]'
            }`}
          >
            🇮🇳 All Corridors ({zones.length})
          </button>

          {/* Quick Tirunelveli Focus Button */}
          <button
            type="button"
            onClick={handleFocusTirunelveli}
            className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              (activeCityFilter || '').toLowerCase() === 'tirunelveli'
                ? 'bg-cyan-500 text-white shadow-cyan-glow'
                : 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>🎯 Tirunelveli</span>
          </button>

          {availableCities.filter(c => c && typeof c === 'string' && c.toLowerCase() !== 'tirunelveli').map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCityFilter(c)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                (activeCityFilter || '').toLowerCase() === (c || '').toLowerCase()
                  ? 'bg-cyan-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#282C37]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Map Control Tools */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/95 dark:bg-[#1A1D24]/95 backdrop-blur-md border border-slate-200 dark:border-[#2E3340] shadow-lg pointer-events-auto">
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Map DOM Element */}
      <div ref={mapContainerRef} className="w-full h-full z-10" />

      {/* Bottom Floating Legend Bar */}
      <div className="absolute bottom-3 left-3 z-400 p-2 rounded-2xl bg-white/95 dark:bg-[#1A1D24]/95 backdrop-blur-md border border-slate-200 dark:border-[#2E3340] shadow-lg flex items-center gap-3 text-[10px] font-bold pointer-events-auto">
        <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 ring-2 ring-cyan-500/30" />
          <span>Tirunelveli Hubs</span>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/30" />
          <span>Other Active Zones</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-400">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400 ring-2 ring-slate-400/30" />
          <span>Offline</span>
        </div>
      </div>
    </div>
  );
};
