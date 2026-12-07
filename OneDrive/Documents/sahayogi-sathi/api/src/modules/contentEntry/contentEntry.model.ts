import { Schema, model } from 'mongoose';

export const CONTENT_KINDS = ['program', 'event', 'impact', 'gallery'] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

const contentEntrySchema = new Schema({
  kind: { type: String, enum: CONTENT_KINDS, required: true, index: true },
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, trim: true, lowercase: true },
  summary: { type: String, trim: true, default: '' },
  description: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: '' },
  image: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  date: { type: String, trim: true, default: '' },
  targetAmount: { type: Number, min: 0, default: 0 },
  raisedAmount: { type: Number, min: 0, default: 0 },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
}, { timestamps: true, versionKey: false });

contentEntrySchema.index({ kind: 1, slug: 1 }, { unique: true });
contentEntrySchema.index({ kind: 1, published: 1, featured: -1, order: 1, createdAt: -1 });

export const ContentEntry = model('ContentEntry', contentEntrySchema);
