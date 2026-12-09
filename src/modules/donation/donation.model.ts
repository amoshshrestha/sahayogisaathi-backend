import { Schema, model } from 'mongoose';

const donationSchema = new Schema({
  reference: { type: String, required: true, unique: true, immutable: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, enum: ['NPR'], default: 'NPR' },
  purpose: { type: String, trim: true, default: 'General support' },
  message: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['New', 'Contacted', 'Received', 'Cancelled'], default: 'New' },
  notes: { type: String, trim: true, default: '' },
}, { timestamps: true, versionKey: false });
donationSchema.index({ status: 1, createdAt: -1 });
export const Donation = model('Donation', donationSchema);
