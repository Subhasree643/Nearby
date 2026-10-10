/**
 * Geocoding Service for Nearby Hyperlocal Platform
 * OpenStreetMap Nominatim integration with caching & offline fallback.
 * Modular interface allows drop-in replacement with Google Maps Geocoding or Mapbox.
 */

const cache = new Map();

/**
 * Forward Geocoding: Converts an address string to coordinates { lat, lng, displayName, city, area }
 */
export async function geocode(query) {
  if (!query || typeof query !== 'string' || !query.trim()) {
    return null;
  }

  const cleanQuery = query.trim();
  const cacheKey = `geo:${cleanQuery.toLowerCase()}`;
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      cleanQuery
    )}&limit=1&addressdetails=1`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'NearbyDeliveryApp/2.0 (operations@nearby.in)',
        'Accept-Language': 'en'
      },
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const item = data[0];
        const addr = item.address || {};
        const result = {
          lat: Number(parseFloat(item.lat).toFixed(6)),
          lng: Number(parseFloat(item.lon).toFixed(6)),
          displayName: item.display_name,
          city: addr.city || addr.town || addr.state_district || 'Urban District',
          area: addr.suburb || addr.neighbourhood || addr.residential || cleanQuery,
          postalCode: addr.postcode || ''
        };

        cache.set(cacheKey, result);
        return result;
      }
    }
  } catch (err) {
    console.warn(`Geocoding remote notice for "${cleanQuery}":`, err.message);
  }

  return null;
}

/**
 * Reverse Geocoding: Converts { lat, lng } to address components
 */
export async function reverseGeocode(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);

  if (isNaN(numLat) || isNaN(numLng)) {
    return null;
  }

  const cacheKey = `rev:${numLat.toFixed(4)},${numLng.toFixed(4)}`;
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${numLat}&lon=${numLng}&addressdetails=1`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'NearbyDeliveryApp/2.0 (operations@nearby.in)',
        'Accept-Language': 'en'
      },
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const result = {
        lat: numLat,
        lng: numLng,
        street: addr.road || addr.pedestrian || '',
        area: addr.suburb || addr.neighbourhood || addr.residential || 'Central Zone',
        city: addr.city || addr.town || addr.county || 'Metro Region',
        postalCode: addr.postcode || '',
        displayName: data.display_name
      };

      cache.set(cacheKey, result);
      return result;
    }
  } catch (err) {
    console.warn(`Reverse geocoding remote notice for (${numLat}, ${numLng}):`, err.message);
  }

  const fallback = {
    lat: numLat,
    lng: numLng,
    street: '',
    area: 'Central Zone',
    city: 'Metro Region',
    postalCode: '',
    displayName: `${numLat.toFixed(4)}, ${numLng.toFixed(4)}`
  };
  cache.set(cacheKey, fallback);
  return fallback;
}

export default {
  geocode,
  reverseGeocode
};
