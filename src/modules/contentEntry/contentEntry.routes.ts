import { Router } from 'express';
import { can } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ContentEntry, type ContentKind } from './contentEntry.model.js';
import { createContentEntrySchema, updateContentEntrySchema } from './contentEntry.schema.js';

export const contentEntryRouter = Router();

const collections: { path: string; kind: ContentKind; permission: 'programs' | 'events' | 'impact' | 'gallery' }[] = [
  { path: 'programs', kind: 'program', permission: 'programs' },
  { path: 'events', kind: 'event', permission: 'events' },
  { path: 'impact', kind: 'impact', permission: 'impact' },
  { path: 'gallery', kind: 'gallery', permission: 'gallery' },
];

for (const collection of collections) {
  const { path, kind, permission } = collection;
  contentEntryRouter.get(`/${path}`, asyncHandler(async (_req, res) => {
    const rows = await ContentEntry.find({ kind, published: true }).sort({ featured: -1, order: 1, date: -1, createdAt: -1 }).lean();
    res.json(rows);
  }));
  contentEntryRouter.get(`/${path}/admin/all`, can(permission, 'view'), asyncHandler(async (_req, res) => {
    const rows = await ContentEntry.find({ kind }).sort({ order: 1, date: -1, createdAt: -1 }).lean();
    res.json(rows);
  }));
  contentEntryRouter.post(`/${path}`, can(permission, 'create'), validate(createContentEntrySchema), asyncHandler(async (req, res) => {
    const row = await ContentEntry.create({ ...req.body, kind });
    res.status(201).json(row);
  }));
  contentEntryRouter.put(`/${path}/:id`, can(permission, 'update'), validate(updateContentEntrySchema), asyncHandler(async (req, res) => {
    const row = await ContentEntry.findOneAndUpdate({ _id: req.params.id, kind }, { $set: req.body }, { new: true, runValidators: true });
    if (!row) throw ApiError.notFound('Content item not found');
    res.json(row);
  }));
  contentEntryRouter.delete(`/${path}/:id`, can(permission, 'delete'), asyncHandler(async (req, res) => {
    const row = await ContentEntry.findOneAndDelete({ _id: req.params.id, kind });
    if (!row) throw ApiError.notFound('Content item not found');
    res.json({ message: 'Content item deleted' });
  }));
}
