import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    meeting: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    leftAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['joined', 'left'],
      default: 'joined',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

participantSchema.index({ meeting: 1, user: 1, status: 1 });
participantSchema.index({ meeting: 1, status: 1 });

export const Participant = mongoose.model('Participant', participantSchema);
