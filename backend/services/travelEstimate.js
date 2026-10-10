/**
 * Travel Time & ETA Estimation Service for Nearby Hyperlocal Platform
 * Haversine distance with configurable urban transit speeds & traffic factor.
 * Abstracted behind getTravelEstimate(from, to, options) for drop-in OSRM/Google Maps replacement.
 */

/**
 * Calculate distance between two GPS coordinates using Haversine formula (km)
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) {
    return 0;
  }
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Get comprehensive travel and ETA estimate
 * @param {Object} from - { lat, lng } or { latitude, longitude }
 * @param {Object} to - { lat, lng } or { latitude, longitude }
 * @param {Object} options - { speedKmh = 22, prepMinutes = 0, trafficBufferMinutes = 3 }
 */
export function getTravelEstimate(from, to, options = {}) {
  const fromLat = from?.lat ?? from?.latitude;
  const fromLng = from?.lng ?? from?.longitude;
  const toLat = to?.lat ?? to?.latitude;
  const toLng = to?.lng ?? to?.longitude;

  const speedKmh = options.speedKmh || 22; // Average 22 km/h city speed for two-wheelers
  const prepMinutes = options.prepMinutes || 0;
  const trafficBuffer = options.trafficBufferMinutes !== undefined ? options.trafficBufferMinutes : 3;

  if (fromLat === undefined || fromLng === undefined || toLat === undefined || toLng === undefined) {
    return {
      distanceKm: 3.5,
      travelMinutes: 20 + prepMinutes,
      estimatedArrival: new Date(Date.now() + (20 + prepMinutes) * 60000)
    };
  }

  const distanceKm = calculateHaversineDistance(fromLat, fromLng, toLat, toLng);
  // Travel time in minutes: (distance / speed) * 60 + traffic buffer
  const transitMinutes = Math.ceil((distanceKm / speedKmh) * 60) + trafficBuffer;
  const totalMinutes = Math.max(3, transitMinutes + prepMinutes);

  return {
    distanceKm,
    transitMinutes,
    prepMinutes,
    totalMinutes,
    estimatedArrival: new Date(Date.now() + totalMinutes * 60000)
  };
}

export default {
  calculateHaversineDistance,
  getTravelEstimate
};
