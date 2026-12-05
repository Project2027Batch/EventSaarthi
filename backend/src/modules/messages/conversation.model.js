import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      }],
      required: true,
      validate: [
        (participants) => participants.length === 2
          && !participants[0].equals(participants[1]),
        'A conversation must have two distinct participants'
      ]
    },
    bookingRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      unique: true,
      sparse: true
    },
    lastMessage: { type: String, trim: true, maxlength: 5000, default: '' }
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, updatedAt: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
