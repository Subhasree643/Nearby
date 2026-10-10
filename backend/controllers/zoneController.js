import { z } from 'zod';
import { Zone } from '../models/Zone.js';
import { calculateHaversineDistance } from '../services/travelEstimate.js';
import { geocode, reverseGeocode } from '../services/geocodingService.js';

/**
 * List all active service zones (or all if admin)
 */
export const getZones = async (req, res) => {
  try {
    const { city, all } = req.query;
    const query = {};

    // Only admins can view inactive zones by passing all=true
    if (!all || req.user?.role !== 'admin') {
      query.isActive = true;
    }

    if (city) {
      query.city = new RegExp(`^${city.trim()}$`, 'i');
    }

    const zones = await Zone.find(query).sort({ city: 1, name: 1 }).lean();

    // Map GeoJSON center to { lat, lng } for intuitive consumption
    const formatted = zones.map((z) => ({
      ...z,
      centerCoords: {
        lat: z.center?.coordinates?.[1] ?? null,
        lng: z.center?.coordinates?.[0] ?? null
      }
    }));

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted
    });
  } catch (error) {
    console.error('Error fetching zones:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve service zones.' });
  }
};

/**
 * Get Zone By ID
 */
export const getZoneById = async (req, res) => {
  try {
    const { id } = req.params;
    const zone = await Zone.findById(id).lean();

    if (!zone) {
      return res.status(404).json({ success: false, message: 'Service zone not found.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...zone,
        centerCoords: {
          lat: zone.center?.coordinates?.[1] ?? null,
          lng: zone.center?.coordinates?.[0] ?? null
        }
      }
    });
  } catch (error) {
    console.error('Error fetching zone by id:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve service zone.' });
  }
};

/**
 * Create New Service Zone (Admin Only)
 */
export const createZone = async (req, res) => {
  try {
    const zoneSchema = z.object({
      name: z.string().min(2, 'Zone name is required.'),
      city: z.string().min(2, 'City is required.'),
      code: z.string().optional(),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      radiusKm: z.number().min(0.5).max(100).default(10),
      baseFare: z.number().min(0).default(40),
      perKmFare: z.number().min(0).default(12),
      maxDeliveryKm: z.number().min(1).max(150).default(15),
      avgSpeedKmh: z.number().min(5).max(100).default(22),
      surgeMultiplier: z.number().min(1.0).max(5.0).default(1.0),
      surgeReason: z.string().optional(),
      isActive: z.boolean().default(true)
    });

    const parsed = zoneSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid zone parameters.'
      });
    }

    const data = parsed.data;

    const existing = await Zone.findOne({ name: data.name.trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: `A zone named "${data.name}" already exists.` });
    }

    const newZone = new Zone({
      name: data.name.trim(),
      city: data.city.trim(),
      code: data.code?.trim() || `${data.city.slice(0, 3).toUpperCase()}-${data.name.slice(0, 3).toUpperCase()}`,
      center: {
        type: 'Point',
        coordinates: [data.lng, data.lat] // GeoJSON [lng, lat]
      },
      radiusKm: data.radiusKm,
      baseFare: data.baseFare,
      perKmFare: data.perKmFare,
      maxDeliveryKm: data.maxDeliveryKm,
      avgSpeedKmh: data.avgSpeedKmh,
      surgeMultiplier: data.surgeMultiplier,
      surgeReason: data.surgeReason,
      isActive: data.isActive
    });

    await newZone.save();

    return res.status(201).json({
      success: true,
      message: `Service zone "${newZone.name}" created successfully.`,
      data: newZone
    });
  } catch (error) {
    console.error('Error creating service zone:', error);
    return res.status(500).json({ success: false, message: 'Failed to create service zone.' });
  }
};

/**
 * Update Service Zone (Admin Only)
 */
export const updateZone = async (req, res) => {
  try {
    const { id } = req.params;
    const zone = await Zone.findById(id);

    if (!zone) {
      return res.status(404).json({ success: false, message: 'Zone not found.' });
    }

    const {
      name,
      city,
      code,
      lat,
      lng,
      radiusKm,
      baseFare,
      perKmFare,
      maxDeliveryKm,
      avgSpeedKmh,
      surgeMultiplier,
      surgeReason,
      isActive
    } = req.body;

    if (name) zone.name = name.trim();
    if (city) zone.city = city.trim();
    if (code) zone.code = code.trim();
    if (lat !== undefined && lng !== undefined) {
      zone.center = { type: 'Point', coordinates: [Number(lng), Number(lat)] };
    }
    if (radiusKm !== undefined) zone.radiusKm = Number(radiusKm);
    if (baseFare !== undefined) zone.baseFare = Number(baseFare);
    if (perKmFare !== undefined) zone.perKmFare = Number(perKmFare);
    if (maxDeliveryKm !== undefined) zone.maxDeliveryKm = Number(maxDeliveryKm);
    if (avgSpeedKmh !== undefined) zone.avgSpeedKmh = Number(avgSpeedKmh);
    if (surgeMultiplier !== undefined) zone.surgeMultiplier = Number(surgeMultiplier);
    if (surgeReason !== undefined) zone.surgeReason = surgeReason;
    if (isActive !== undefined) zone.isActive = Boolean(isActive);

    await zone.save();

    return res.status(200).json({
      success: true,
      message: `Zone "${zone.name}" updated successfully.`,
      data: zone
    });
  } catch (error) {
    console.error('Error updating zone:', error);
    return res.status(500).json({ success: false, message: 'Failed to update zone.' });
  }
};

/**
 * Delete Service Zone (Admin Only)
 */
export const deleteZone = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Zone.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Zone not found.' });
    }

    return res.status(200).json({
      success: true,
      message: `Zone "${deleted.name}" removed.`
    });
  } catch (error) {
    console.error('Error deleting zone:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete zone.' });
  }
};

/**
 * Check If Coordinate / Trip is Serviceable within Active Zones
 */
export const checkServiceable = async (req, res) => {
  try {
    await seedPilotZonesIfEmpty();

    const { lat, lng, pickup, drop } = req.body;

    const checkPoint = (targetLat, targetLng, zones) => {
      for (const z of zones) {
        const centerLng = z.center?.coordinates?.[0];
        const centerLat = z.center?.coordinates?.[1];
        if (centerLat !== undefined && centerLng !== undefined) {
          const dist = calculateHaversineDistance(centerLat, centerLng, targetLat, targetLng);
          if (dist <= z.radiusKm) {
            return { inside: true, zone: z, distanceToCenter: dist };
          }
        }
      }
      return { inside: false };
    };

    const activeZones = await Zone.find({ isActive: true }).lean();

    if (activeZones.length === 0) {
      return res.status(200).json({
        serviceable: false,
        reason: 'NO_ACTIVE_ZONES',
        message: 'No service zones are currently active. Please check back shortly.'
      });
    }

    // Case 1: Full trip check (pickup and drop)
    if (pickup?.lat !== undefined && drop?.lat !== undefined) {
      const pickupCheck = checkPoint(pickup.lat, pickup.lng, activeZones);
      const dropCheck = checkPoint(drop.lat, drop.lng, activeZones);

      if (!pickupCheck.inside) {
        return res.status(200).json({
          serviceable: false,
          reason: 'PICKUP_OUT_OF_ZONE',
          message: 'Pickup location is outside our active delivery coverage.'
        });
      }

      if (!dropCheck.inside) {
        return res.status(200).json({
          serviceable: false,
          reason: 'DROP_OUT_OF_ZONE',
          message: 'Destination drop location is outside our active delivery coverage.'
        });
      }

      const activeZone = pickupCheck.zone;
      const tripDistance = calculateHaversineDistance(pickup.lat, pickup.lng, drop.lat, drop.lng);

      if (tripDistance > (activeZone.maxDeliveryKm || 15)) {
        return res.status(200).json({
          serviceable: false,
          reason: 'DISTANCE_EXCEEDED',
          distanceKm: tripDistance,
          maxAllowedKm: activeZone.maxDeliveryKm,
          message: `Delivery distance (${tripDistance} km) exceeds maximum limit (${activeZone.maxDeliveryKm} km) for this zone.`
        });
      }

      // Authoritative Server-Side Fare Calculation
      const baseFare = activeZone.baseFare || 40.0;
      const distanceFare = Number((tripDistance * (activeZone.perKmFare || 12.0)).toFixed(2));
      const platformFee = 5.0;
      const surgeMultiplier = activeZone.surgeMultiplier || 1.0;
      const totalFare = Math.round((baseFare + distanceFare + platformFee) * surgeMultiplier);

      return res.status(200).json({
        serviceable: true,
        zone: {
          id: activeZone._id,
          name: activeZone.name,
          city: activeZone.city,
          code: activeZone.code
        },
        distanceKm: tripDistance,
        fare: {
          baseFare,
          distanceFare,
          platformFee,
          surgeMultiplier,
          totalFare
        }
      });
    }

    // Case 2: Single point check
    if (lat !== undefined && lng !== undefined) {
      const pointCheck = checkPoint(Number(lat), Number(lng), activeZones);
      if (pointCheck.inside) {
        return res.status(200).json({
          serviceable: true,
          zone: {
            id: pointCheck.zone._id,
            name: pointCheck.zone.name,
            city: pointCheck.zone.city,
            code: pointCheck.zone.code,
            baseFare: pointCheck.zone.baseFare,
            perKmFare: pointCheck.zone.perKmFare
          }
        });
      } else {
        return res.status(200).json({
          serviceable: false,
          reason: 'OUT_OF_ZONE',
          message: 'We are not available in your area yet. Click Notify Me to get alerted when service expands!'
        });
      }
    }

    return res.status(400).json({ success: false, message: 'Please provide valid coordinates to check.' });
  } catch (error) {
    console.error('Error checking serviceability:', error);
    return res.status(500).json({ success: false, message: 'Failed to verify zone serviceability.' });
  }
};

/**
 * Customer "Notify Me" Expansion Subscription
 */
export const subscribeLaunchNotification = async (req, res) => {
  try {
    const { email, phone, area, city } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ success: false, message: 'Please provide an email or phone number.' });
    }

    // Save to the nearest zone or first active zone
    const zone = await Zone.findOne({ isActive: true });
    if (zone) {
      zone.notificationSubscribers.push({
        email: email?.trim().toLowerCase(),
        phone: phone?.trim(),
        area: area || undefined
      });
      await zone.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Thank you! We have registered your interest and will notify you as soon as Nearby launches in your neighbourhood.'
    });
  } catch (error) {
    console.error('Error subscribing to notification:', error);
    return res.status(500).json({ success: false, message: 'Failed to save notification subscription.' });
  }
};

/**
 * Geocoding Forward Search
 */
export const geocodeAddress = async (req, res) => {
  try {
    const { q } = req.query;
    const result = await geocode(q);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Geocoding Reverse Search
 */
export const reverseGeocodeCoords = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    const result = await reverseGeocode(lat, lng);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
