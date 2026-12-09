import { Router } from 'express';
import mongoose, { Schema } from 'mongoose';
import { z } from 'zod';
import { can } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { Donation } from './donation.model.js';

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.union([z.literal(''), z.email()]).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  amount: z.coerce.number().int().min(1).max(100000000),
  purpose: z.string().trim().max(160).optional().default('General support'),
  message: z.string().trim().max(2500).optional().default(''),
});
const updateSchema = z.object({ status: z.enum(['New', 'Contacted', 'Received', 'Cancelled']).optional(), notes: z.string().trim().max(4000).optional() }).refine((v) => Object.keys(v).length > 0, 'Provide a field to update');
const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });
const Counter = mongoose.models.DonationCounter ?? mongoose.model('DonationCounter', counterSchema);
async function nextRef() {
  const result = await Counter.findOneAndUpdate({ _id: 'donation' }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `DON-${1000 + result.seq}`;
}

export const donationRouter = Router();
donationRouter.post('/', validate(createSchema), asyncHandler(async (req, res) => {
  const donation = await Donation.create({ ...req.body, reference: await nextRef() });
  res.status(201).json({ message: 'Donation pledge received. Our team will contact you with the next steps.', reference: donation.reference });
}));
donationRouter.get('/admin/all', can('donations', 'view'), asyncHandler(async (_req, res) => {
  res.json(await Donation.find().sort({ createdAt: -1 }).lean());
}));
donationRouter.put('/:id', can('donations', 'update'), validate(updateSchema), asyncHandler(async (req, res) => {
  const row = await Donation.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!row) throw ApiError.notFound('Donation record not found');
  res.json(row);
}));
donationRouter.delete('/:id', can('donations', 'delete'), asyncHandler(async (req, res) => {
  const row = await Donation.findByIdAndDelete(req.params.id);
  if (!row) throw ApiError.notFound('Donation record not found');
  res.json({ message: 'Donation record deleted' });
}));
