import mongoose from 'mongoose';

const RecentlyAccessedSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, index: true },
    item_type: { type: String, required: true },
    item_id: { type: String, required: true },
    item_title: { type: String, required: true },
    item_subtitle: { type: String, default: '' },
    route_url: { type: String, required: true },
    accessed_at: { type: Date, default: Date.now }
  },
  {
    timestamps: { createdAt: 'accessed_at', updatedAt: false }
  }
);

RecentlyAccessedSchema.index({ user_id: 1, accessed_at: -1 });

export const RecentlyAccessed =
  mongoose.models.RecentlyAccessed || mongoose.model('RecentlyAccessed', RecentlyAccessedSchema);
export default RecentlyAccessed;
