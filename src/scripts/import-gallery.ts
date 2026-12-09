import type { Dirent } from 'node:fs';
/**
 * Imports a folder of photos into the website gallery: each file is copied into
 * the uploads folder and a gallery entry is created with its /uploads/... path.
 *
 *   npm run import-gallery                      # from ../sahayogisaathi/public/images/cameraroll, as drafts
 *   npm run import-gallery -- --publish         # publish them straight away
 *   npm run import-gallery -- --from D:/photos  # any other folder
 *   npm run import-gallery -- --dry-run
 */
import { copyFile, readdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { connectDB, disconnectDB } from '../config/db.js';
import { config } from '../config/env.js';
import { ContentEntry } from '../modules/contentEntry/contentEntry.model.js';
import { storedFileName, UPLOADS_URL_PREFIX } from '../modules/upload/upload.controller.js';

const fromIndex = process.argv.indexOf('--from');
const IMAGE_DIRECTORY = resolve(
  process.cwd(),
  fromIndex > -1 && process.argv[fromIndex + 1] ? process.argv[fromIndex + 1] : '../sahayogisaathi/public/images/cameraroll',
);
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);
const dryRun = process.argv.includes('--dry-run');
const publishOnImport = process.argv.includes('--publish');

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function titleFromFilename(filename: string, fallbackNumber: number): string {
  const base = filename.replace(/\.[^.]+$/, '');
  const words = base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!words) return `Community photo ${fallbackNumber}`;
  return words.charAt(0).toUpperCase() + words.slice(1);
}

async function main(): Promise<void> {
  await connectDB();

  try {
    let entries: Dirent[];
    try {
      entries = await readdir(IMAGE_DIRECTORY, { withFileTypes: true });
    } catch {
      throw new Error(
        `Gallery folder not found: ${IMAGE_DIRECTORY}\nPass --from <folder>, or put your image files in that folder.`,
      );
    }

    const imageFiles = entries
      .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase()))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

    if (imageFiles.length === 0) {
      console.log(`No supported images found in ${IMAGE_DIRECTORY}`);
      return;
    }

    const latest = await ContentEntry.findOne({ kind: 'gallery' })
      .sort({ order: -1 })
      .select('order')
      .lean();
    let nextOrder = (latest?.order ?? 0) + 1;

    let imported = 0;
    let skipped = 0;
    let publishedExisting = 0;
    const slugsInThisRun = new Set<string>();

    console.log(`Found ${imageFiles.length} image(s) in ${IMAGE_DIRECTORY}`);
    if (dryRun) console.log('DRY RUN — no database records will be created.');
    console.log(`New items will be ${publishOnImport ? 'published' : 'saved as drafts'} on the website.\n`);

    for (const filename of imageFiles) {
      const baseSlug = slugify(filename) || `community-photo-${nextOrder}`;
      let slug = baseSlug;
      let suffix = 2;
      while (slugsInThisRun.has(slug)) {
        slug = `${baseSlug}-${suffix++}`;
      }
      slugsInThisRun.add(slug);

      const existing = await ContentEntry.findOne({ kind: 'gallery', slug }).select('_id published').lean();
      if (existing) {
        if (publishOnImport && !existing.published && !dryRun) {
          await ContentEntry.updateOne({ _id: existing._id }, { $set: { published: true } });
          publishedExisting += 1;
          console.log(`PUBLISHED existing: ${filename}`);
        } else {
          skipped += 1;
          console.log(`SKIP (already exists): ${filename}`);
        }
        continue;
      }

      const title = titleFromFilename(filename, nextOrder);
      const storedName = storedFileName(filename, extname(filename).toLowerCase().replace('.jpeg', '.jpg'), 'photo');
      const image = `${UPLOADS_URL_PREFIX}/images/${storedName}`;
      if (dryRun) {
        console.log(`WOULD IMPORT: ${title} → ${image}`);
      } else {
        await copyFile(join(IMAGE_DIRECTORY, filename), join(config.uploadDir, 'images', storedName));
        await ContentEntry.create({
          kind: 'gallery',
          title,
          slug,
          image,
          category: 'Community moments',
          summary: '',
          description: '',
          featured: false,
          published: publishOnImport,
          order: nextOrder,
        });
        console.log(`IMPORTED: ${title}`);
      }
      imported += 1;
      nextOrder += 1;
    }

    console.log('\nGallery import summary:');
    console.log(`  ${dryRun ? 'Would import' : 'Imported'}: ${imported}`);
    console.log(`  Skipped: ${skipped}`);
    if (publishOnImport) console.log(`  Existing drafts published: ${publishedExisting}`);
    if (!publishOnImport && !dryRun && imported > 0) {
      console.log('\nNew entries are drafts. Review them in Admin → Photo Gallery, then publish them when ready.');
      console.log('To import new photos as published, run: npm run import-gallery -- --publish');
    }
  } finally {
    await disconnectDB();
  }
}

main().catch((error: unknown) => {
  console.error('Gallery import failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
