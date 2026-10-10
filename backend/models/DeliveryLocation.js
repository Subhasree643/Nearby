import mongoose from 'mongoose';

const DeliveryLocationSchema = new mongoose.Schema(
  {
    order_id: { type: String, required: true, index: true },
    delivery_partner_id: { type: String, required: true, index: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    speed: { type: Number, default: null },
    heading: { type: Number, default: null },
    battery_level: { type: Number, default: null },
    createdAt: { type: Date, default: Date.now, expires: 86400 } // TTL 24h
  },
  {
    timestamps: { createdAt: true, updatedAt: 'updated_at' }
  }
);

DeliveryLocationSchema.index({ order_id: 1, createdAt: -1 });

export const DeliveryLocation =
  mongoose.models.DeliveryLocation || mongoose.model('DeliveryLocation', DeliveryLocationSchema);
export default DeliveryLocation;
