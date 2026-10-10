import mongoose from 'mongoose';
import crypto from 'crypto';

const OrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    customerId: { type: String, required: true },
    customerName: { type: String },
    customerPhone: { type: String },
    agentId: { type: String, default: null },
    agentName: { type: String },
    agentPhone: { type: String },
    agentVehicle: { type: String },
    agentAvatar: { type: String },
    requestedAgentId: { type: String, default: null },
    requestedAgentName: { type: String },
    assignmentMode: {
      type: String,
      enum: ['AUTO_BROADCAST', 'SPECIFIC_DRIVER'],
      default: 'AUTO_BROADCAST'
    },
    shopId: { type: String, default: null, index: true },
    shopName: { type: String },
    sourceType: {
      type: String,
      enum: ['CUSTOMER_PARCEL', 'SHOP_DELIVERY', 'ERRAND', 'SHOP_PICKUP'],
      default: 'CUSTOMER_PARCEL'
    },
    direction: { type: String, enum: ['SEND', 'RECEIVE'], default: 'SEND' },
    timing: { type: String, enum: ['NOW', 'SCHEDULE', 'SCHEDULED'], default: 'NOW' },
    scheduledTime: { type: Date },
    status: {
      type: String,
      enum: [
        'PLACED',
        'CONFIRMED',
        'AGENT_ASSIGNED',
        'PICKED_UP',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
        // Legacy aliases
        'SEARCHING',
        'ACCEPTED',
        'IN_TRANSIT',
        'ARRIVED'
      ],
      default: 'PLACED'
    },
    currentStep: { type: Number, default: 1 },
    statusHistory: [
      {
        status: { type: String, required: true },
        at: { type: Date, default: Date.now },
        by: { type: String },
        reason: { type: String }
      }
    ],
    cancellationReason: { type: String },
    cancelledBy: { type: String },

    // Public Share Tracking Token (allows guest/recipient viewing without login)
    shareToken: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(16).toString('hex')
    },

    // Masked Relay Contact for privacy
    maskedContact: {
      virtualNumber: { type: String, default: '+91 80 4719 3320' },
      extension: { type: String, default: () => Math.floor(1000 + Math.random() * 9000).toString() }
    },

    // Physical Addresses
    pickupAddress: { type: mongoose.Schema.Types.Mixed },
    dropAddress: { type: mongoose.Schema.Types.Mixed },
    pickupStreet: { type: String },
    pickupArea: { type: String },
    pickupCity: { type: String },
    pickupContactName: { type: String },
    pickupContactPhone: { type: String },
    pickupLat: { type: Number },
    pickupLng: { type: Number },
    pickupLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: [Number] // [longitude, latitude]
    },

    dropStreet: { type: String },
    dropArea: { type: String },
    dropCity: { type: String },
    dropContactName: { type: String },
    dropContactPhone: { type: String },
    dropLat: { type: Number },
    dropLng: { type: Number },
    dropLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: [Number] // [longitude, latitude]
    },

    // Telemetry & Route
    driverLatitude: { type: Number },
    driverLongitude: { type: Number },
    distanceKm: { type: Number, default: 3.5 },
    estimatedMinutes: { type: Number, default: 25 },
    estimatedDeliveryAt: { type: Date },

    // Package & Shop Order Items
    itemDescription: { type: String, required: true },
    packageWeight: { type: String, default: 'Up to 2kg' },
    packageWeightKg: { type: Number, default: 1.0 },
    items: [
      {
        id: { type: String },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, default: 1 },
        category: { type: String }
      }
    ],
    isFragile: { type: Boolean, default: false },
    isPriority: { type: Boolean, default: false },
    isStealthMode: { type: Boolean, default: false },
    isErrandChain: { type: Boolean, default: false },
    errandStops: { type: mongoose.Schema.Types.Mixed },

    // Zone reference
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone' },
    zoneName: { type: String },

    // Fare & Payment
    baseFare: { type: Number, default: 40.0 },
    distanceFare: { type: Number, default: 25.0 },
    platformFee: { type: Number, default: 5.0 },
    priorityFee: { type: Number, default: 0.0 },
    surgeMultiplier: { type: Number, default: 1.0 },
    totalFare: { type: Number, required: true },
    amountPaise: {
      type: Number,
      default: function () {
        return this.totalFare !== undefined && this.totalFare !== null
          ? Math.round(Number(this.totalFare) * 100)
          : undefined;
      }
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'ONLINE', 'UPI', 'CARD', 'KHATA'],
      default: 'COD'
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'REFUNDED', 'FAILED'],
      default: 'UNPAID'
    },
    codAmount: { type: Number, default: 0.0 },
    deliveryOtp: { type: String, required: true },

    // Razorpay Integration Fields
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    lastFailedPaymentId: { type: String },
    refundId: { type: String },
    refundStatus: { type: String },
    refundAmount: { type: Number },

    // Customer Complaint / Support Ticket Flow
    complaint: {
      category: { type: String },
      description: { type: String },
      status: { type: String, enum: ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'], default: 'OPEN' },
      filedAt: { type: Date },
      resolution: { type: String }
    },

    // Post Delivery Feedback & Dual Ratings (Shop + Agent)
    isRated: { type: Boolean, default: false },
    ratedAt: { type: Date },
    customerRating: { type: Number },
    customerReview: { type: String },
    shopRating: { type: Number },
    shopReview: { type: String },
    agentRating: { type: Number },
    agentReview: { type: String },
    completedAt: { type: Date },
    assignedAt: { type: Date },
    acceptedAt: { type: Date }
  },
  {
    timestamps: true
  }
);

// Automatically sync amountPaise with integer paise representation of totalFare
OrderSchema.pre('save', function () {
  if (this.totalFare !== undefined && this.totalFare !== null) {
    this.amountPaise = Math.round(Number(this.totalFare) * 100);
  }
});

// Indexes
OrderSchema.index({ customerId: 1 });
OrderSchema.index({ agentId: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ createdAt: -1 });

export const Order = mongoose.models.Order || mongoose.model('Order', OrderSchema);
export default Order;
