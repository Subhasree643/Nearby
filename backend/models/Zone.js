import mongoose from 'mongoose';

const ZoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    code: { type: String, trim: true, uppercase: true },
    center: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true
      }
    },
    radiusKm: { type: Number, default: 10.0 },
    polygon: {
      type: {
        type: String,
        enum: ['Polygon']
      },
      coordinates: [[[Number]]]
    },
    isActive: { type: Boolean, default: true, index: true },
    baseFare: { type: Number, default: 40.0 },
    perKmFare: { type: Number, default: 12.0 },
    maxDeliveryKm: { type: Number, default: 15.0 },
    avgSpeedKmh: { type: Number, default: 22.0 },
    surgeMultiplier: { type: Number, default: 1.0 },
    surgeReason: { type: String },
    notificationSubscribers: [
      {
        email: { type: String, trim: true, lowercase: true },
        phone: { type: String, trim: true },
        area: { type: String, trim: true },
        requestedAt: { type: Date, default: Date.now }
      }
    ]
  },
  {
    timestamps: true
  }
);

// 2dsphere index on zone center for geospatial queries
ZoneSchema.index({ center: '2dsphere' });

export const Zone = mongoose.models.Zone || mongoose.model('Zone', ZoneSchema);
export default Zone;
