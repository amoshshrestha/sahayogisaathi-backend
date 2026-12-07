/**
 * Seeds the Sahayogi Sathi website with the initial content records and
 * built-in admin roles. Safe to run repeatedly: existing edits are retained.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { ContentEntry } from '../modules/contentEntry/contentEntry.model.js';
import { LegalPage } from '../modules/legalPage/legalPage.model.js';
import { ensureSystemRoles } from '../modules/role/role.service.js';

const ENTRIES = [
  {
    kind: 'program', title: 'Handwashing station at Bhaktapur School', slug: 'handwashing-station-bhaktapur-school',
    category: 'Health & hygiene', summary: 'Supporting healthier school environments by improving access to handwashing facilities.',
    description: 'A practical school-based initiative focused on hygiene access and everyday prevention. Add approved photos and further details through the admin panel.',
    image: '/images/community.svg', published: true, featured: true, order: 1,
  },
  {
    kind: 'program', title: 'Reusable sanitary pad distribution', slug: 'reusable-sanitary-pad-distribution',
    category: 'Health & dignity', summary: 'Promoting menstrual health, dignity and access to reusable menstrual products.',
    description: 'This initiative supports conversations about menstrual health and practical access to reusable sanitary products. Update the description as programme details are confirmed.',
    image: '/images/education.svg', published: true, featured: true, order: 2,
  },
];

const LEGAL_PAGES = [
  { slug: 'privacy', title: 'Privacy', content: 'Sahayogi Sathi uses the information you submit through this website only to respond to your message, volunteer application or donation pledge. We limit access to authorised team members and do not sell personal information. Contact the organisation to ask about information you have submitted. This policy should be reviewed and approved by the organisation before production publication.' },
  { slug: 'terms', title: 'Terms of use', content: 'Website content is provided for general information about Sahayogi Sathi and its community activities. Programme details, donation coordination and event information may change. Please contact the organisation to confirm current information. This page should be reviewed and approved before production publication.' },
];

async function main() {
  await connectDB();
  try {
    await ensureSystemRoles();
    for (const entry of ENTRIES) {
      const exists = await ContentEntry.exists({ kind: entry.kind, slug: entry.slug });
      if (!exists) await ContentEntry.create(entry);
      console.log(`${exists ? 'Kept' : 'Created'} ${entry.kind}: ${entry.title}`);
    }
    for (const page of LEGAL_PAGES) {
      const exists = await LegalPage.exists({ slug: page.slug });
      if (!exists) await LegalPage.create(page);
    }
    console.log('Sahayogi Sathi seed complete.');
  } finally {
    await disconnectDB();
  }
}

main().catch((error: unknown) => { console.error('Seed failed:', error); process.exitCode = 1; });
