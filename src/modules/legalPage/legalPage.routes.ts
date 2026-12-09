import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { can } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { crudHandlers } from '../../utils/crud.js';
import { atLeastOneField, atLeastOneFieldError, optionalText, requiredString, slugInput } from '../../utils/zod.js';
import { LegalPage } from './legalPage.model.js';

/**
 * A legal page is served at the website's top level (/privacy), so it must not
 * take the address of a page the website already has.
 */
const RESERVED_SLUGS = new Set([
  'about', 'mission', 'programs', 'events', 'gallery', 'impact', 'donate', 'volunteer', 'contact',
  'uploads', 'images', 'api', 'admin',
]);

const fields = {
  slug: slugInput.refine((slug) => !RESERVED_SLUGS.has(slug), {
    error: 'That web address is already used by another page on the website',
  }),
  title: requiredString('Title'),
  content: optionalText(100_000),
  published: z.boolean(),
};

const createLegalPageSchema = z.object(fields).partial().required({ slug: true, title: true });
const updateLegalPageSchema = z.object(fields).partial().refine(atLeastOneField, atLeastOneFieldError);

const pages = crudHandlers(LegalPage, {
  name: 'Legal page',
  deletedMessage: 'Legal page deleted',
  sort: { title: 1 },
});

export const legalPageRouter = Router();

/** GET /api/legal-pages — published pages, for the website footer. */
legalPageRouter.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    res.json(await LegalPage.find({ published: true }).select('slug title -_id').sort({ title: 1 }).lean());
  }),
);

legalPageRouter.get('/admin/all', can('legalPages', 'view'), pages.list());
legalPageRouter.post('/', can('legalPages', 'create'), validate(createLegalPageSchema), pages.create);

/** GET /api/legal-pages/:slug — the public page. */
legalPageRouter.get(
  '/:slug',
  asyncHandler(async (req: Request<{ slug: string }>, res: Response) => {
    const page = await LegalPage.findOne({ slug: req.params.slug.toLowerCase(), published: true });
    if (!page) throw ApiError.notFound('Page not found');
    res.json(page);
  }),
);

legalPageRouter
  .route('/:id')
  .put(can('legalPages', 'update'), validate(updateLegalPageSchema), pages.update)
  .delete(can('legalPages', 'delete'), pages.remove);
