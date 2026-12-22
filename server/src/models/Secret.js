import mongoose from 'mongoose';

const secretSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  ciphertext: { type: String, required: true },
  iv: { type: String, required: true },
  manageHash: { type: String, required: true, unique: true },
  status: {
    type: String,
    enum: ['waiting', 'opened', 'cancelled'],
    default: 'waiting',
  },
  openedAt: { type: Date, default: null },
  expiresAt: { type: Date, required: true, expires: 0 },
  createdAt: { type: Date, default: Date.now },
});

export const Secret = mongoose.model('Secret', secretSchema);