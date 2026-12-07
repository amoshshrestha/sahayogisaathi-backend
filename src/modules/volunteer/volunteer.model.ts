import { Schema, model } from 'mongoose';

const volunteerSchema = new Schema({
  reference: { type: String, required: true, unique: true, immutable: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, trim: true, default: '' },
  interest: { type: String, trim: true, default: '' },
  availability: { type: String, trim: true, default: '' },
  message: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['New', 'Reviewed', 'Contacted', 'Accepted', 'Declined'], default: 'New' },
  notes: { type: String, trim: true, default: '' },
}, { timestamps: true, versionKey: false });
volunteerSchema.index({ status: 1, createdAt: -1 });
export const VolunteerApplication = model('VolunteerApplication', volunteerSchema);
