import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    text: { type: String, trim: true, maxlength: 5000 },
    attachmentUrl: { type: String, trim: true, maxlength: 2048 },
    quoteRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quote'
    },
    isRead: { type: Boolean, default: false }
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
