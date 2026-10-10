import { z } from 'zod';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Zone } from '../models/Zone.js';
import { calculateHaversineDistance, getTravelEstimate } from '../services/travelEstimate.js';
import { emitOrderStatusUpdate } from '../sockets/locationSocket.js';

/**
 * List all shops with search, category filtering, and location-based ETA/Fee calculation
 */
export const getShops = async (req, res) => {
  try {
    const { q, category, lat, lng, city } = req.query;

    // A shop must have a validated Point location to be listed
    const query = {
      role: 'shop',
      isVerified: true,
      isActive: true,
      'location.type': 'Point',
      'location.coordinates': { $exists: true, $size: 2 }
    };

    if (q) {
      const searchRegex = new RegExp(q.trim(), 'i');
      query.$or = [
        { shopName: searchRegex },
        { shopCategory: searchRegex },
        { 'products.name': searchRegex }
      ];
    }

    if (category && category !== 'All') {
      query.shopCategory = new RegExp(category.trim(), 'i');
    }

    const shops = await User.find(query)
      .select('id username fullName shopName shopCategory shopAddress avatar rating trustScore isOpen minimumOrder prepTimeMins products location')
      .lean();

    const userLat = (lat !== undefined && lat !== null && lat !== '') ? Number(lat) : null;
    const userLng = (lng !== undefined && lng !== null && lng !== '') ? Number(lng) : null;

    if (userLat !== null && userLng !== null) {
      const activeZones = await Zone.find({ isActive: true }).lean();
      let customerZone = null;
      for (const z of activeZones) {
        const centerLng = z.center?.coordinates?.[0];
        const centerLat = z.center?.coordinates?.[1];
        if (centerLat !== undefined && centerLng !== undefined) {
          const dist = calculateHaversineDistance(centerLat, centerLng, userLat, userLng);
          if (dist <= (z.radiusKm || 15)) {
            customerZone = z;
            break;
          }
        }
      }

      if (!customerZone) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
          message: 'No active delivery coverage zone covers your current location.'
        });
      }

      const zoneSpeed = customerZone.avgSpeedKmh || 22.0;
      const zoneBase = customerZone.baseFare ?? 40.0;
      const zonePerKm = customerZone.perKmFare ?? 12.0;
      const zoneSurge = customerZone.surgeMultiplier ?? 1.0;
      const maxKm = customerZone.maxDeliveryKm || 15.0;

      const filteredAndEnriched = [];
      for (const s of shops) {
        const sLng = s.location.coordinates[0];
        const sLat = s.location.coordinates[1];

        // Check if shop is within customer zone
        const distToCenter = calculateHaversineDistance(
          customerZone.center.coordinates[1],
          customerZone.center.coordinates[0],
          sLat,
          sLng
        );
        if (distToCenter > (customerZone.radiusKm || 15)) {
          continue;
        }

        const distanceKm = calculateHaversineDistance(userLat, userLng, sLat, sLng);
        if (distanceKm > maxKm) {
          continue;
        }

        const estMinutes = (s.prepTimeMins || 15) + Math.round((distanceKm / zoneSpeed) * 60) + 5;
        const estDeliveryFee = Math.round((zoneBase + distanceKm * zonePerKm) * zoneSurge);

        filteredAndEnriched.push({
          ...s,
          distanceKm,
          estMinutes,
          estDeliveryFee
        });
      }

      return res.status(200).json({
        success: true,
        count: filteredAndEnriched.length,
        data: filteredAndEnriched
      });
    }

    const enrichedShops = shops.map((s) => ({
      ...s,
      distanceKm: null,
      estMinutes: null,
      estDeliveryFee: null
    }));

    return res.status(200).json({
      success: true,
      count: enrichedShops.length,
      data: enrichedShops
    });
  } catch (error) {
    console.error('Error fetching shops:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve shops.' });
  }
};

/**
 * Get Single Shop Details with Full Product Catalog
 */
export const getShopById = async (req, res) => {
  try {
    const { id } = req.params;
    const shop = await User.findOne({
      $or: [{ id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
      role: 'shop'
    }).lean();

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found.' });
    }

    return res.status(200).json({
      success: true,
      data: shop
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch shop details.' });
  }
};

/**
 * Customer creates a Shop Order with item selection and minimum order validation
 */
export const createShopOrder = async (req, res) => {
  try {
    const schema = z.object({
      shopId: z.string().min(1, 'Shop ID is required.'),
      items: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          price: z.number().min(0),
          quantity: z.number().int().min(1),
          category: z.string().optional()
        })
      ).min(1, 'Select at least one item from the shop.'),
      dropAddress: z.object({
        street: z.string().min(2),
        area: z.string().optional(),
        city: z.string().optional(),
        contactName: z.string().min(1),
        contactPhone: z.string().min(10),
        coords: z.object({ lat: z.number(), lng: z.number() }).optional()
      }),
      paymentMethod: z.enum(['COD', 'ONLINE', 'UPI', 'KHATA']).default('COD'),
      instructions: z.string().optional()
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid shop order payload.'
      });
    }

    const { shopId, items, dropAddress, paymentMethod, instructions } = parsed.data;

    const shop = await User.findOne({
      $or: [{ id: shopId }, { _id: shopId.match(/^[0-9a-fA-F]{24}$/) ? shopId : null }],
      role: 'shop'
    });

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Merchant not found.' });
    }

    if (!shop.isOpen) {
      return res.status(400).json({
        success: false,
        code: 'SHOP_CLOSED',
        message: `${shop.shopName || 'This shop'} is currently closed. Please order during open hours.`
      });
    }

    if (!shop.location?.coordinates || !Array.isArray(shop.location.coordinates) || shop.location.coordinates.length < 2) {
      return res.status(400).json({
        success: false,
        code: 'SHOP_NO_LOCATION',
        message: 'Merchant does not have a verified location.'
      });
    }

    // Fail closed: Active zones check
    const activeZones = await Zone.find({ isActive: true }).lean();
    if (!activeZones || activeZones.length === 0) {
      return res.status(400).json({
        success: false,
        code: 'OUTSIDE_SERVICE_AREA',
        message: 'No active delivery coverage zones are currently operational.'
      });
    }

    const dropLat = dropAddress.coords?.lat;
    const dropLng = dropAddress.coords?.lng;
    if (dropLat === undefined || dropLng === undefined) {
      return res.status(400).json({
        success: false,
        code: 'OUTSIDE_SERVICE_AREA',
        message: 'Valid drop location coordinates are required.'
      });
    }

    const shopCoords = shop.location.coordinates;
    let matchedZone = null;
    for (const z of activeZones) {
      const centerLng = z.center?.coordinates?.[0];
      const centerLat = z.center?.coordinates?.[1];
      if (centerLat !== undefined && centerLng !== undefined) {
        const dist = calculateHaversineDistance(centerLat, centerLng, shopCoords[1], shopCoords[0]);
        if (dist <= (z.radiusKm || 15)) {
          matchedZone = z;
          break;
        }
      }
    }

    if (!matchedZone) {
      return res.status(400).json({
        success: false,
        code: 'OUTSIDE_SERVICE_AREA',
        message: 'Merchant is outside active service zones.'
      });
    }

    const distanceKm = calculateHaversineDistance(shopCoords[1], shopCoords[0], dropLat, dropLng);
    if (distanceKm > (matchedZone.maxDeliveryKm || 15)) {
      return res.status(400).json({
        success: false,
        code: 'OUTSIDE_SERVICE_AREA',
        message: `Delivery distance (${distanceKm} km) exceeds maximum delivery radius of ${matchedZone.maxDeliveryKm || 15} km.`
      });
    }

    // Calculate subtotal
    const itemsTotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);

    if (shop.minimumOrder && itemsTotal < shop.minimumOrder) {
      return res.status(400).json({
        success: false,
        code: 'MINIMUM_ORDER_NOT_MET',
        message: `Minimum order amount for ${shop.shopName} is ₹${shop.minimumOrder}. Current cart value: ₹${itemsTotal}.`
      });
    }

    const baseDeliveryFee = matchedZone.baseFare ?? 35;
    const perKmRate = matchedZone.perKmFare ?? 10;
    const itemsTotalPaise = Math.round(itemsTotal * 100);
    const baseDeliveryFeePaise = Math.round(baseDeliveryFee * 100);
    const distanceFarePaise = Math.round(distanceKm * perKmRate * 100);
    const platformFeePaise = Math.round(5 * 100);
    const totalFarePaise = itemsTotalPaise + baseDeliveryFeePaise + distanceFarePaise + platformFeePaise;
    const distanceFare = distanceFarePaise / 100;
    const platformFee = 5;
    const totalFare = totalFarePaise / 100;

    const orderId = `NB-SHP-${Math.floor(10000 + Math.random() * 90000)}`;
    const deliveryOtp = Math.floor(100000 + Math.random() * 900000).toString();

    const order = new Order({
      id: orderId,
      customerId: req.user.id,
      customerName: req.user.fullName || 'Customer',
      customerPhone: req.user.phone || dropAddress.contactPhone,
      shopId: shop.id,
      shopName: shop.shopName || shop.fullName,
      sourceType: 'SHOP_DELIVERY',
      direction: 'SEND',
      timing: 'NOW',
      status: 'PLACED',
      currentStep: 1,
      statusHistory: [
        {
          status: 'PLACED',
          at: new Date(),
          by: req.user.id,
          reason: 'Customer placed order from merchant catalog'
        }
      ],
      pickupStreet: shop.shopAddress || `${shop.shopName}, Central Market`,
      pickupArea: shop.shopAddress?.split(',')?.[0] || 'Market Area',
      pickupCity: matchedZone.city,
      pickupContactName: shop.shopName,
      pickupContactPhone: shop.phone,
      pickupLat: shopCoords[1],
      pickupLng: shopCoords[0],
      pickupLocation: { type: 'Point', coordinates: [shopCoords[0], shopCoords[1]] },

      dropStreet: dropAddress.street,
      dropArea: dropAddress.area || '',
      dropCity: matchedZone.city,
      dropContactName: dropAddress.contactName,
      dropContactPhone: dropAddress.contactPhone,
      dropLat,
      dropLng,
      dropLocation: { type: 'Point', coordinates: [dropLng, dropLat] },

      itemDescription: `${items.length} items from ${shop.shopName}: ${items.map((i) => `${i.name} (${i.quantity}x)`).join(', ')}`,
      items,
      distanceKm,
      estimatedMinutes: (shop.prepTimeMins || 15) + Math.round((distanceKm / (matchedZone.avgSpeedKmh || 22)) * 60),

      baseFare: itemsTotal + baseDeliveryFee,
      distanceFare,
      platformFee,
      totalFare,
      amountPaise: totalFarePaise,
      paymentMethod,
      paymentStatus: 'UNPAID',
      codAmount: paymentMethod === 'COD' ? totalFare : 0,
      deliveryOtp
    });

    await order.save();

    // Broadcast live to shop room if socket connected
    const io = req.app?.get('io');
    if (io) {
      io.to(`shop_${shop.id}`).emit('new_incoming_order', {
        orderId: order.id,
        itemsTotal,
        totalFare,
        customerName: order.customerName,
        itemsCount: items.length
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Shop order placed successfully! Awaiting merchant confirmation.',
      data: order
    });
  } catch (error) {
    console.error('Error creating shop order:', error);
    return res.status(500).json({ success: false, message: 'Failed to create shop order.' });
  }
};

/**
 * PHASE 7: Merchant Catalog & Inventory Management
 */
export const updateShopStatus = async (req, res) => {
  try {
    const { isOpen, prepTimeMins } = req.body;
    const shop = await User.findOne({ id: req.user.id, role: 'shop' });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop partner not found.' });
    }

    if (typeof isOpen === 'boolean') shop.isOpen = isOpen;
    if (typeof prepTimeMins === 'number') shop.prepTimeMins = prepTimeMins;
    await shop.save();

    return res.status(200).json({
      success: true,
      message: `Shop is now ${shop.isOpen ? 'OPEN' : 'CLOSED'} (Prep time: ${shop.prepTimeMins} mins).`,
      data: { isOpen: shop.isOpen, prepTimeMins: shop.prepTimeMins }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update shop status.' });
  }
};

export const addProduct = async (req, res) => {
  try {
    const productSchema = z.object({
      name: z.string().min(2, 'Product name is required.'),
      description: z.string().optional(),
      price: z.number().min(0, 'Price must be positive.'),
      category: z.string().default('General'),
      stock: z.number().int().min(0).default(50),
      image: z.string().optional(),
      isAvailable: z.boolean().default(true)
    });

    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message });
    }

    const shop = await User.findOne({ id: req.user.id, role: 'shop' });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found.' });
    }

    const newProd = {
      id: `PRD-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      ...parsed.data
    };

    shop.products.push(newProd);
    await shop.save();

    return res.status(201).json({
      success: true,
      message: `Product "${newProd.name}" added to catalog.`,
      data: newProd
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to add product.' });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const shop = await User.findOne({ id: req.user.id, role: 'shop' });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found.' });
    }

    const prod = shop.products.find((p) => p.id === productId || p._id?.toString() === productId);
    if (!prod) {
      return res.status(404).json({ success: false, message: 'Product not found in your catalog.' });
    }

    const { name, price, stock, isAvailable, category, description, image } = req.body;
    if (name) prod.name = name;
    if (price !== undefined) prod.price = Number(price);
    if (stock !== undefined) prod.stock = Number(stock);
    if (isAvailable !== undefined) prod.isAvailable = Boolean(isAvailable);
    if (category) prod.category = category;
    if (description !== undefined) prod.description = description;
    if (image !== undefined) prod.image = image;

    await shop.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: prod
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update product.' });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const shop = await User.findOne({ id: req.user.id, role: 'shop' });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found.' });
    }

    shop.products = shop.products.filter((p) => p.id !== productId && p._id?.toString() !== productId);
    await shop.save();

    return res.status(200).json({
      success: true,
      message: 'Product removed from catalog.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to remove product.' });
  }
};

/**
 * Merchant Order Acceptance with Timeout
 */
export const acceptShopOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findOne({ id, shopId: req.user.id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found for your store.' });
    }

    if (order.status !== 'PLACED') {
      return res.status(400).json({ success: false, message: `Cannot accept order in status ${order.status}.` });
    }

    order.status = 'CONFIRMED';
    order.currentStep = 2;
    order.statusHistory.push({
      status: 'CONFIRMED',
      at: new Date(),
      by: req.user.id,
      reason: 'Merchant confirmed order and started preparation'
    });

    await order.save();
    emitOrderStatusUpdate(order, 'CONFIRMED', 'Store accepted order and is preparing items.');

    return res.status(200).json({
      success: true,
      message: 'Order confirmed and marked for preparation.',
      data: order
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to accept order.' });
  }
};

export const rejectShopOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const order = await Order.findOne({ id, shopId: req.user.id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found for your store.' });
    }

    order.status = 'CANCELLED';
    order.cancellationReason = reason || 'Items out of stock at merchant';
    order.cancelledBy = req.user.id;
    order.statusHistory.push({
      status: 'CANCELLED',
      at: new Date(),
      by: req.user.id,
      reason: order.cancellationReason
    });

    await order.save();
    emitOrderStatusUpdate(order, 'CANCELLED', `Order rejected: ${order.cancellationReason}`);

    return res.status(200).json({
      success: true,
      message: 'Order cancelled.',
      data: order
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to reject order.' });
  }
};
