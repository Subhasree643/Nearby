import mongoose from 'mongoose';

const ChatMessageSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, index: true },
    sender: { type: String, enum: ['user', 'bot', 'agent', 'support'], required: true },
    message: { type: String, required: true },
    order_id: { type: String, default: null, index: true },
    action_link: { type: String, default: null },
    action_label: { type: String, default: null }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false }
  }
);

ChatMessageSchema.index({ user_id: 1, created_at: 1 });

export const ChatMessage =
  mongoose.models.ChatMessage || mongoose.model('ChatMessage', ChatMessageSchema);
export default ChatMessage;
