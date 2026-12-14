
import { connectDB, disconnectDB } from '../config/db.js';
import { ContentEntry } from '../modules/contentEntry/contentEntry.model.js';

const GALLERY_BASE_URL =
  'https://sahayogisaathi.org/images/cameraroll';

const IMAGE_COUNT = 9;

const dryRun = process.argv.includes('--dry-run');
const publishOnImport = process.argv.includes('--publish');

function slugify(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

function titleFromFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, '');
}

async function main(): Promise<void> {
  await connectDB();

  try {
    const imageFiles = Array.from(
      { length: IMAGE_COUNT },
      (_, index) => `${index + 1}.jpg`,
    );

    const latest = await ContentEntry.findOne({
      kind: 'gallery',
    })
      .sort({ order: -1 })
      .select('order')
      .lean();

    let nextOrder = (latest?.order ?? 0) + 1;

    let imported = 0;
    let skipped = 0;
    let publishedExisting = 0;

    console.log(`Found ${imageFiles.length} gallery images.`);
    console.log(`Mode: ${dryRun ? 'DRY RUN' : publishOnImport ? 'PUBLISH' : 'DRAFT'}\n`);

    for (const filename of imageFiles) {
      const slug = slugify(filename);
      const title = titleFromFilename(filename);
      const image = `${GALLERY_BASE_URL}/${filename}`;

      const existing = await ContentEntry.findOne({
        kind: 'gallery',
        slug,
      })
        .select('_id published')
        .lean();

      if (existing) {
        if (publishOnImport && !existing.published && !dryRun) {
          await ContentEntry.updateOne(
            { _id: existing._id },
            { $set: { published: true } },
          );

          publishedExisting++;
          console.log(`PUBLISHED EXISTING: ${filename}`);
        } else {
          skipped++;
          console.log(`SKIPPED: ${filename}`);
        }

        continue;
      }

      if (dryRun) {
        console.log(`WOULD IMPORT: ${title}`);
        console.log(`URL: ${image}\n`);
      } else {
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

        console.log(`IMPORTED: ${filename}`);
      }

      imported++;
      nextOrder++;
    }

    console.log('\n========== IMPORT SUMMARY ==========');
    console.log(`Imported: ${imported}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Existing drafts published: ${publishedExisting}`);
    console.log('====================================');

  } finally {
    await disconnectDB();
  }
}

main().catch((error: unknown) => {
  console.error('Gallery import failed:', error);
  process.exitCode = 1;
});
