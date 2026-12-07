import { Router } from 'express';
import mongoose, { Schema } from 'mongoose';
import { z } from 'zod';
import { can } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { VolunteerApplication } from './volunteer.model.js';

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email(),
  phone: z.string().trim().max(40).optional().default(''),
  interest: z.string().trim().max(160).optional().default(''),
  availability: z.string().trim().max(160).optional().default(''),
  message: z.string().trim().max(4000).optional().default(''),
});
const updateSchema = z.object({ status: z.enum(['New', 'Reviewed', 'Contacted', 'Accepted', 'Declined']).optional(), notes: z.string().trim().max(4000).optional() }).refine((v) => Object.keys(v).length > 0, 'Provide a field to update');

const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });
const Counter = mongoose.models.VolunteerCounter ?? mongoose.model('VolunteerCounter', counterSchema);
async function nextRef() {
  const result = await Counter.findOneAndUpdate({ _id: 'volunteer' }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `VOL-${1000 + result.seq}`;
}

export const volunteerRouter = Router();
volunteerRouter.post('/', validate(createSchema), asyncHandler(async (req, res) => {
  const application = await VolunteerApplication.create({ ...req.body, reference: await nextRef() });
  res.status(201).json({ message: 'Volunteer application received', reference: application.reference });
}));
volunteerRouter.get('/admin/all', can('volunteers', 'view'), asyncHandler(async (_req, res) => {
  res.json(await VolunteerApplication.find().sort({ createdAt: -1 }).lean());
}));
volunteerRouter.put('/:id', can('volunteers', 'update'), validate(updateSchema), asyncHandler(async (req, res) => {
  const row = await VolunteerApplication.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!row) throw ApiError.notFound('Volunteer application not found');
  res.json(row);
}));
volunteerRouter.delete('/:id', can('volunteers', 'delete'), asyncHandler(async (req, res) => {
  const row = await VolunteerApplication.findByIdAndDelete(req.params.id);
  if (!row) throw ApiError.notFound('Volunteer application not found');
  res.json({ message: 'Volunteer application deleted' });
}));
