import { Router } from 'express';
import { activityLogRouter } from './modules/activityLog/activityLog.routes.js';
import { adminUserRouter } from './modules/adminUser/adminUser.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { enquiryRouter } from './modules/enquiry/enquiry.routes.js';
import { legalPageRouter } from './modules/legalPage/legalPage.routes.js';
import { roleRouter } from './modules/role/role.routes.js';
import { siteSettingsRouter } from './modules/siteSettings/siteSettings.routes.js';
import { taskRouter } from './modules/task/task.routes.js';
import { uploadRouter } from './modules/upload/upload.routes.js';
import { contentEntryRouter } from './modules/contentEntry/contentEntry.routes.js';
import { volunteerRouter } from './modules/volunteer/volunteer.routes.js';
import { donationRouter } from './modules/donation/donation.routes.js';

export const router = Router();

// Staff portal accounts
router.use('/auth', authRouter);
router.use('/admin-users', adminUserRouter);
router.use('/roles', roleRouter);
router.use('/activity-logs', activityLogRouter);

// Workspace
router.use('/dashboard', dashboardRouter);
router.use('/enquiries', enquiryRouter);
router.use('/tasks', taskRouter);

// Website
router.use('/site-settings', siteSettingsRouter);
router.use('/legal-pages', legalPageRouter);
router.use('/upload', uploadRouter);
router.use('/', contentEntryRouter);
router.use('/volunteers', volunteerRouter);
router.use('/donations', donationRouter);
