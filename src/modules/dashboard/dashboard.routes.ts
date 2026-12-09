import { Router, type Request, type Response } from 'express';
import { can, requireUser } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ContentEntry } from '../contentEntry/contentEntry.model.js';
import { Donation } from '../donation/donation.model.js';
import { Enquiry } from '../enquiry/enquiry.model.js';
import { VolunteerApplication } from '../volunteer/volunteer.model.js';
import { Task } from '../task/task.model.js';

const TIMEZONE = 'Asia/Kathmandu';
const DAY_MS = 24 * 60 * 60 * 1000;
const CHART_DAYS = 30;
function startOfDay(date: Date): Date {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  return new Date(`${parts}T00:00:00+05:45`);
}
const dayKey = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = new Date(today.getTime() + DAY_MS);
  const chartStart = new Date(today.getTime() - (CHART_DAYS - 1) * DAY_MS);
  const previousStart = new Date(chartStart.getTime() - CHART_DAYS * DAY_MS);

  const [newEnquiries, thisPeriod, lastPeriod, openTasks, dueToday, overdue, unpublishedItems,
    newVolunteers, newDonations, perDay, recentEnquiries, myTasks] = await Promise.all([
    Enquiry.countDocuments({ status: 'New' }),
    Enquiry.countDocuments({ createdAt: { $gte: chartStart } }),
    Enquiry.countDocuments({ createdAt: { $gte: previousStart, $lt: chartStart } }),
    Task.countDocuments({ done: false }),
    Task.countDocuments({ done: false, dueDate: { $gte: today, $lt: tomorrow } }),
    Task.countDocuments({ done: false, dueDate: { $lt: today } }),
    ContentEntry.countDocuments({ published: false }),
    VolunteerApplication.countDocuments({ status: 'New' }),
    Donation.countDocuments({ status: 'New' }),
    Enquiry.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: chartStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } }, count: { $sum: 1 } } },
    ]),
    Enquiry.find().populate('owner', 'name email').sort({ createdAt: -1 }).limit(5),
    Task.find({ done: false, assignee: { $in: [user.id, null] } }).populate('assignee', 'name email').sort({ dueDate: 1, createdAt: 1 }).limit(20),
  ]);

  const counts = new Map(perDay.map((row) => [row._id, row.count]));
  const volume = Array.from({ length: CHART_DAYS }, (_, index) => {
    const date = new Date(chartStart.getTime() + index * DAY_MS);
    const key = dayKey(date);
    return { date: key, count: counts.get(key) ?? 0 };
  });
  myTasks.sort((a, b) => Number(a.dueDate === null) - Number(b.dueDate === null));
  res.json({
    stats: {
      newEnquiries,
      enquiryChange: lastPeriod === 0 ? null : Math.round(((thisPeriod - lastPeriod) / lastPeriod) * 100),
      openTasks, dueToday, overdue, awaitingReview: unpublishedItems,
      newVolunteers, newDonations,
    },
    volume,
    recentEnquiries,
    myTasks: myTasks.slice(0, 5),
  });
});

export const dashboardRouter = Router();
dashboardRouter.get('/', can('dashboard', 'view'), getDashboard);
