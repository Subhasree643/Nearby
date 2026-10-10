import React, { useState, useEffect } from 'react';
import { getSocket, joinOrderTracking, leaveOrderTracking } from '../../services/socket';
import { Zap, BatteryCharging } from 'lucide-react';
export const LiveTrackingMap = ({ orderId, pickupArea, dropArea, status, isPriority }) => {
    // Animated progress along route (0 to 100%)
    const [progress, setProgress] = useState(65);
    const [speed, setSpeed] = useState(28.4);
    const [battery, setBattery] = useState(88);
    const [isLiveConnected, setIsLiveConnected] = useState(true);
    // Subscribe to Socket.IO live updates
    useEffect(() => {
        joinOrderTracking(orderId);
        const socket = getSocket();
        const handleLocation = (data) => {
            if (data.orderId === orderId) {
                setIsLiveConnected(true);
                if (data.speed)
                    setSpeed(data.speed);
                if (data.batteryLevel)
                    setBattery(data.batteryLevel);
                // Map latitude/longitude to visual SVG progress
                if (data.progress !== undefined) {
                    setProgress(data.progress);
                } else if (data.latitude) {
                    setProgress((prev) => Math.min(95, Math.max(10, prev + 2)));
                }
            }
        };
        socket.on('location_changed', handleLocation);
        // Auto-advance slight simulation if order in transit
        const interval = setInterval(() => {
            if (status === 'IN_TRANSIT') {
                setProgress((prev) => (prev >= 92 ? 40 : prev + 1.2));
                setSpeed((prev) => +(24 + Math.random() * 8).toFixed(1));
            }
        }, 3000);
        return () => {
            leaveOrderTracking(orderId);
            socket.off('location_changed', handleLocation);
            clearInterval(interval);
        };
    }, [orderId, status]);
    // Calculate SVG Rider marker position along bezier curve
    // Curve: M 100,100 Q 250,140 380,240 T 520,290
    const t = progress / 100;
    const startX = 100;
    const startY = 110;
    const endX = 500;
    const endY = 280;
    const ctrlX = 280;
    const ctrlY = 150;
    // Quadratic Bezier Calculation: B(t) = (1-t)^2*P0 + 2(1-t)t*P1 + t^2*P2
    const riderX = Math.round((1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX);
    const riderY = Math.round((1 - t) * (1 - t) * startY + 2 * (1 - t) * t * ctrlY + t * t * endY);
    return (<div className="relative h-80 sm:h-96 w-full bg-[#E5E9F0] dark:bg-[#161226] rounded-3xl overflow-hidden border border-gray-100 dark:border-white/10 shadow-soft">
      {/* Live Map Canvas SVG */}
      <svg className="w-full h-full object-cover" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">
        {/* Background Land */}
        <rect width="600" height="400" fill="#F4EDE8" className="dark:fill-[#120E22]"/>

        {/* Secondary Roads */}
        <path d="M0,70 Q200,90 400,50 T600,110" stroke="#E6D7CE" strokeWidth="16" fill="none" className="dark:stroke-[#201838]"/>
        <path d="M40,0 Q120,200 70,400" stroke="#E6D7CE" strokeWidth="12" fill="none" className="dark:stroke-[#201838]"/>
        <path d="M0,270 Q300,230 600,300" stroke="#E6D7CE" strokeWidth="14" fill="none" className="dark:stroke-[#201838]"/>
        <path d="M410,0 Q390,200 470,400" stroke="#E6D7CE" strokeWidth="10" fill="none" className="dark:stroke-[#201838]"/>
        <path d="M140,0 C190,150 240,280 310,400" stroke="#E6D7CE" strokeWidth="12" fill="none" className="dark:stroke-[#201838]"/>

        {/* Park / Greenery Area */}
        <rect x="210" y="130" width="100" height="75" rx="14" fill="#D3EADB" className="dark:fill-[#132B22]"/>
        <text x="225" y="172" fill="#1E8A5F" fontSize="11" fontWeight="bold" opacity="0.85" className="dark:fill-[#34D399]">
          Central Park
        </text>

        {/* Lake / Waterbody */}
        <rect x="360" y="260" width="115" height="65" rx="14" fill="#DCEBFA" className="dark:fill-[#142338]"/>
        <text x="378" y="298" fill="#3B82F6" fontSize="10" fontWeight="bold" opacity="0.85">
          Waterfront Promenade
        </text>

        {/* Planned Route Polyline */}
        <path d="M 100,110 Q 280,150 500,280" stroke="#E8590C" strokeWidth="6" strokeDasharray="8 5" fill="none" className="animate-pulse"/>

        {/* Pickup Pin (A) */}
        <g transform={`translate(${startX}, ${startY})`}>
          <circle r="18" fill="#4A1942" fillOpacity="0.25"/>
          <circle r="11" fill="#4A1942"/>
          <text x="-4" y="4" fill="#FFFFFF" fontSize="10" fontWeight="bold">A</text>
          <text x="-35" y="-16" fill="#4A1942" fontSize="11" fontWeight="bold" className="dark:fill-white">
            Pickup: {pickupArea || 'Pickup Location'}
          </text>
        </g>

        {/* Drop Pin (B) */}
        <g transform={`translate(${endX}, ${endY})`}>
          <circle r="18" fill="#1E8A5F" fillOpacity="0.25"/>
          <circle r="11" fill="#1E8A5F"/>
          <text x="-4" y="4" fill="#FFFFFF" fontSize="10" fontWeight="bold">B</text>
          <text x="-30" y="-16" fill="#1E8A5F" fontSize="11" fontWeight="bold" className="dark:fill-emerald-400">
            Drop: {dropArea || 'Delivery Destination'}
          </text>
        </g>

        {/* Animated Rider Live Marker */}
        <g transform={`translate(${riderX}, ${riderY})`} className="transition-transform duration-700 ease-out">
          <circle r="26" fill="#E8590C" fillOpacity="0.2" className="animate-ping"/>
          <circle r="18" fill="#E8590C" fillOpacity="0.4"/>
          <circle r="12" fill="#E8590C" stroke="#FFFFFF" strokeWidth="2.5"/>
          <text x="-6" y="4" fill="#FFFFFF" fontSize="12">🏍</text>
        </g>
      </svg>

      {/* Floating Telemetry Badge Top-Left */}
      <div className="absolute top-4 left-4 bg-white/95 dark:bg-[#1F222B]/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-sm border border-slate-200 dark:border-[#2E3340] flex items-center gap-3">
        <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"/>
        <div>
          <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
            <span>Rider Live Stream</span>
            {isPriority && (<span className="bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[9px] font-bold px-1.5 py-0.2 rounded-md uppercase border border-rose-200 dark:border-rose-900/50">
                Priority
              </span>)}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            Speed: <strong className="text-cyan-600 dark:text-cyan-400">{speed} km/h</strong> • Route: {progress}% Complete
          </div>
        </div>
      </div>

      {/* GPS & Battery Status Bottom-Right */}
      <div className="absolute bottom-4 right-4 flex items-center gap-2">
        <div className="bg-plum-900/90 dark:bg-[#201838]/90 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-[11px] font-bold shadow-md flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-emerald-400"/>
          <span>Socket.IO Live</span>
        </div>
        <div className="bg-plum-900/90 dark:bg-[#201838]/90 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-[11px] font-bold shadow-md flex items-center gap-1.5">
          <BatteryCharging className="w-3 h-3 text-coral-400"/>
          <span>{battery}%</span>
        </div>
      </div>
    </div>);
};
