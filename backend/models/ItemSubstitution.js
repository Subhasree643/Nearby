import mongoose from 'mongoose';

const ItemSubstitutionSchema = new mongoose.Schema(
  {
    order_id: { type: String, required: true, index: true },
    original_item: { type: String, required: true },
    suggested_item: { type: String, required: true },
    price_diff: { type: Number, default: 0.0 },
    reason: { type: String },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'APPROVED', 'DECLINED', 'REJECTED'],
      default: 'PENDING'
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false }
  }
);

ItemSubstitutionSchema.index({ order_id: 1, created_at: -1 });

export const ItemSubstitution =
  mongoose.models.ItemSubstitution || mongoose.model('ItemSubstitution', ItemSubstitutionSchema);
export default ItemSubstitution;
