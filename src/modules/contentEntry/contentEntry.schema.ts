import { z } from 'zod';
import { atLeastOneField, atLeastOneFieldError, numberInput, optionalText, requiredString } from '../../utils/zod.js';

const fields = {
  title: requiredString('Title', 160),
  slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens'),
  summary: optionalText(1000),
  description: optionalText(10000),
  category: optionalText(100),
  image: z.string().trim().max(1000).refine((value) => !value || value.startsWith('/') || /^https?:\/\//i.test(value), 'Use a web URL or a site-relative image path').optional(),
  location: optionalText(180),
  date: optionalText(40),
  targetAmount: numberInput('Target amount').pipe(z.number().min(0)).optional(),
  raisedAmount: numberInput('Raised amount').pipe(z.number().min(0)).optional(),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  order: numberInput('Order').pipe(z.number().int()).optional(),
};

export const createContentEntrySchema = z.object(fields).required({ title: true, slug: true });
export const updateContentEntrySchema = z.object(fields).partial().refine(atLeastOneField, atLeastOneFieldError);
