import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Request, Response } from 'express';
import multer from 'multer';
import { config } from '../../config/env.js';
import type { NoParams } from '../../types/http.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

/** Public URL prefix the uploads folder is served under (see app.ts). */
export const UPLOADS_URL_PREFIX = '/uploads';

const IMAGE_SUBFOLDER = 'images';
const DOCUMENT_SUBFOLDER = 'documents';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;

/** The stored extension comes from the file type, never from the uploaded file name. */
const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
};
const DOCUMENT_TYPES: Record<string, string> = { 'application/pdf': '.pdf' };

for (const folder of [IMAGE_SUBFOLDER, DOCUMENT_SUBFOLDER]) {
  mkdirSync(join(config.uploadDir, folder), { recursive: true });
}

/** "School Visit.JPG" → "school-visit-1760000000000-a1b2c3.jpg". */
export function storedFileName(originalName: string, extension: string, fallback = 'file'): string {
  const base = originalName
    .replace(/\.[^.]*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || fallback}-${Date.now()}-${randomBytes(3).toString('hex')}${extension}`;
}

function diskUpload(subfolder: string, types: Record<string, string>, maxBytes: number, field: string, error: string) {
  return multer({
    storage: multer.diskStorage({
      destination: join(config.uploadDir, subfolder),
      filename: (_req, file, callback) => callback(null, storedFileName(file.originalname, types[file.mimetype], field)),
    }),
    limits: { fileSize: maxBytes, files: 1 },
    fileFilter: (_req, file, callback) => {
      if (file.mimetype in types) {
        callback(null, true);
        return;
      }
      callback(ApiError.badRequest(error));
    },
  }).single(field);
}

/** POST /api/upload — field "image", one file, 5 MB. */
export const imageUpload = diskUpload(
  IMAGE_SUBFOLDER,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  'image',
  'Only JPEG, PNG, WebP, GIF, AVIF or SVG images can be uploaded',
);

/** POST /api/upload/document — field "document", one PDF, 15 MB. */
export const documentUpload = diskUpload(
  DOCUMENT_SUBFOLDER,
  DOCUMENT_TYPES,
  MAX_DOCUMENT_BYTES,
  'document',
  'Only PDF documents can be uploaded',
);

export interface UploadResponse {
  imageUrl?: string;
  fileUrl?: string;
}

/**
 * POST /api/upload — staff portal images (logo, site photos, programme and gallery images).
 * The file is written to the uploads folder and the response is its path, e.g.
 * "/uploads/images/school-visit-1760000000000-a1b2c3.jpg" — that path is what gets saved in the database.
 */
export const uploadImage = asyncHandler(async (req: Request<NoParams>, res: Response<UploadResponse>) => {
  if (!req.file) throw ApiError.badRequest('Attach an image in the "image" field');
  res.status(201).json({ imageUrl: `${UPLOADS_URL_PREFIX}/${IMAGE_SUBFOLDER}/${req.file.filename}` });
});

/** POST /api/upload/document — website documents and reports. */
export const uploadDocument = asyncHandler(async (req: Request<NoParams>, res: Response<UploadResponse>) => {
  if (!req.file) throw ApiError.badRequest('Attach a PDF in the "document" field');
  res.status(201).json({ fileUrl: `${UPLOADS_URL_PREFIX}/${DOCUMENT_SUBFOLDER}/${req.file.filename}` });
});
