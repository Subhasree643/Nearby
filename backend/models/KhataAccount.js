import mongoose from 'mongoose';

const KhataTransactionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  date: { type: Date, default: Date.now },
  description: { type: String, required: true },
  type: { type: String, enum: ['DEBIT', 'CREDIT'], required: true },
  amount: { type: Number, required: true },
  balanceAfter: { type: Number, required: true }
});

const KhataAccountSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    shopId: { type: String, required: true, index: true },
    shopName: { type: String, required: true },
    shopCategory: { type: String },
    shopPhone: { type: String },
    shopAddress: { type: String },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    balanceDue: { type: Number, default: 0.0 },
    outstandingBalance: { type: Number, default: 0.0 },
    creditLimit: { type: Number, default: 5000.0 },
    billingCycleDays: { type: Number, default: 30 },
    dueDate: { type: Date },
    gracePeriodDays: { type: Number, default: 5 },
    status: {
      type: String,
      enum: ['ACTIVE', 'NEAR_LIMIT', 'SETTLED', 'BLOCKED'],
      default: 'ACTIVE'
    },
    transactions: [KhataTransactionSchema],
    lastTransactionAt: { type: Date }
  },
  {
    timestamps: true
  }
);

KhataAccountSchema.index({ shopId: 1, customerId: 1 });

export const KhataAccount =
  mongoose.models.KhataAccount || mongoose.model('KhataAccount', KhataAccountSchema);
export default KhataAccount;
