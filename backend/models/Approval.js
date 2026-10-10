import mongoose from 'mongoose';

const ApprovalSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    entityId: { type: String, required: true, index: true },
    type: { type: String, enum: ['AGENT', 'SHOP'], required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true
    },
    details: { type: mongoose.Schema.Types.Mixed },
    rejectionReason: { type: String },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
    reviewedBy: { type: String }
  },
  {
    timestamps: true
  }
);

export const Approval = mongoose.models.Approval || mongoose.model('Approval', ApprovalSchema);
export default Approval;
