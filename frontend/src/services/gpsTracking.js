import { api } from './api';

/**
 * Real-Time GPS Tracking & Geolocation Service for Nearby Hyperlocal Platform
 * Hooks into HTML5 Geolocation API, Haversine Distance, Route Interpolation & Real-Time Broadcasts
 */
let cachedHubs = null;
let cachedHubsPromise = null;

/**
 * Fetch dynamic service zone hubs from backend API (cached in memory)
 */
export async function getZoneHubs(forceRefresh = false) {
    if (cachedHubs && !forceRefresh) {
        return cachedHubs;
    }
    if (cachedHubsPromise && !forceRefresh) {
        return cachedHubsPromise;
    }
    cachedHubsPromise = (async () => {
        try {
            const res = await api.getZones();
            if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
                const dynamicHubs = {};
                res.data.forEach((z) => {
                    const key = (z.code || z.name).replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
                    const lat = z.centerCoords?.lat ?? z.center?.coordinates?.[1];
                    const lng = z.centerCoords?.lng ?? z.center?.coordinates?.[0];
                    if (lat !== undefined && lng !== undefined) {
                        dynamicHubs[key] = {
                            lat,
                            lng,
                            name: z.name,
                            city: z.city || '',
                            radiusKm: z.radiusKm || 10,
                            baseFare: z.baseFare || 40,
                            perKmFare: z.perKmFare || 12
                        };
                    }
                });
                cachedHubs = dynamicHubs;
                return dynamicHubs;
            }
        } catch (err) {
            console.warn('Could not fetch active zone hubs:', err.message);
        }
        cachedHubs = {};
        return {};
    })();
    return cachedHubsPromise;
}

export { getZoneHubs as fetchActiveZoneHubs };
/**
 * Calculate distance between two GPS coordinates using Haversine formula (in Kilometers)
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return +(R * c).toFixed(2);
}
/**
 * Calculate bearing/heading angle in degrees (0 - 360) between two points
 */
export function calculateBearing(lat1, lon1, lat2, lon2) {
    const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
    const x = Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
        Math.sin((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.cos(((lon2 - lon1) * Math.PI) / 180);
    const bearing = (Math.atan2(y, x) * 180) / Math.PI;
    return (bearing + 360) % 360;
}
/**
 * Estimate ETA in minutes given distance (km) and speed (km/h)
 */
export function estimateETA(distanceKm, speedKmh = 25) {
    if (speedKmh <= 0)
        speedKmh = 20;
    const hours = distanceKm / speedKmh;
    const minutes = Math.ceil(hours * 60);
    // Add 3 mins for traffic / signals
    return Math.max(1, minutes + 3);
}
/**
 * Start watching Real Device Hardware GPS with automatic network fallback
 */
export function startDeviceGPSWatcher(onSuccess, onError) {
    if (!('geolocation' in navigator)) {
        onError?.({
            code: 0,
            message: 'HTML5 Geolocation is not supported by this browser.'
        });
        return null;
    }
    const parsePosition = (position) => {
        const coords = {
            lat: +position.coords.latitude.toFixed(6),
            lng: +position.coords.longitude.toFixed(6),
            accuracy: position.coords.accuracy || 10,
            heading: position.coords.heading || 0,
            speed: position.coords.speed ? +(position.coords.speed * 3.6).toFixed(1) : 0,
            altitude: position.coords.altitude || 0,
            timestamp: position.timestamp || Date.now()
        };
        onSuccess(coords);
    };
    // 1. Immediately request fast position
    navigator.geolocation.getCurrentPosition(parsePosition, (err) => {
        // If high accuracy satellite GPS is slow indoors, try fast Wi-Fi/cellular network position
        if (err.code === 3) {
            navigator.geolocation.getCurrentPosition(parsePosition, (err2) => {
                onError?.({
                    code: err2.code,
                    message: err2.message || 'GPS signal weak indoors. Please turn on Phone Location/Wi-Fi.'
                });
            }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 30000 });
        }
        else {
            onError?.({ code: err.code, message: err.message });
        }
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
    // 2. Start continuous watcher with generous 25s timeout
    const watchId = navigator.geolocation.watchPosition(parsePosition, (err) => {
        // Don't kill watch on single intermittent timeout
        if (err.code !== 3) {
            onError?.({
                code: err.code,
                message: err.message || 'GPS connection intermittent.'
            });
        }
    }, {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 25000
    });
    return watchId;
}
/**
 * Stop watching device GPS
 */
export function stopDeviceGPSWatcher(watchId) {
    if (navigator.geolocation && watchId !== null && watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
    }
}
/**
 * Generate simulated route waypoints between two coordinate pairs
 */
export function generateRouteWaypoints(start, end, numPoints = 25) {
    const points = [];
    const now = Date.now();
    for (let i = 0; i <= numPoints; i++) {
        const fraction = i / numPoints;
        // Add slight natural curve offset
        const curveOffset = Math.sin(fraction * Math.PI) * 0.008;
        const lat = start.lat + (end.lat - start.lat) * fraction + curveOffset * 0.4;
        const lng = start.lng + (end.lng - start.lng) * fraction + curveOffset;
        const heading = calculateBearing(start.lat, start.lng, end.lat, end.lng);
        const speed = +(22 + Math.sin(fraction * Math.PI * 4) * 8).toFixed(1);
        points.push({
            lat: +lat.toFixed(6),
            lng: +lng.toFixed(6),
            accuracy: 6,
            heading,
            speed,
            altitude: 914,
            timestamp: now + i * 2000
        });
    }
    return points;
}
