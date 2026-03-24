const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate, requireRole } = require('../middleware/auth');
const Notification = require('../models/Notification');
const Holiday = require('../models/Holiday');
const Assignment = require('../models/Assignment');
const Fee = require('../models/Fee');
const Feedback = require('../models/Feedback');
const Mentorship = require('../models/Mentorship');

const router = express.Router();

router.get('/notifications', authenticate, async (req, res) => {
  const userId = req.user._id;
  const list = await Notification.find({
    $or: [{ userId: null }, { userId }],
  })
    .sort({ createdAt: -1 })
    .limit(50);

  const withRead = list.map((n) => ({
    ...n.toObject(),
    read: n.readBy?.some((id) => id.toString() === userId.toString()),
  }));
  res.json({ notifications: withRead });
});

router.post('/notifications/:id/read', authenticate, async (req, res) => {
  const n = await Notification.findById(req.params.id);
  if (!n) return res.status(404).json({ message: 'Not found' });
  if (!n.readBy.some((id) => id.toString() === req.user._id.toString())) {
    n.readBy.push(req.user._id);
    await n.save();
  }
  res.json({ ok: true });
});

router.post(
  '/notifications',
  authenticate,
  requireRole('admin'),
  [body('title').trim().notEmpty(), body('message').trim().notEmpty(), body('userId').optional().isMongoId()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, message, userId, type } = req.body;
    const n = await Notification.create({
      title,
      message,
      userId: userId || null,
      type: type || 'info',
    });
    const io = req.app.get('io');
    if (io) io.emit('notification', { title, message, type: n.type });
    res.status(201).json({ notification: n });
  }
);

router.get('/holidays', authenticate, async (req, res) => {
  const holidays = await Holiday.find().sort({ date: 1 });
  res.json({ holidays });
});

router.post(
  '/holidays',
  authenticate,
  requireRole('admin'),
  [body('title').trim().notEmpty(), body('date').isISO8601(), body('description').optional().trim()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const h = await Holiday.create(req.body);
    res.status(201).json({ holiday: h });
  }
);

router.post(
  '/assignments',
  authenticate,
  requireRole('faculty', 'admin'),
  [
    body('title').trim().notEmpty(),
    body('subject').trim().notEmpty(),
    body('dueDate').isISO8601(),
    body('description').optional().trim(),
    body('course').optional().trim(),
    body('year').optional().isInt(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const a = await Assignment.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ assignment: a });
  }
);

/**
 * Creates fee reminder notifications for students with pending/overdue fees (idempotent per day).
 */
router.post('/fee-reminders/run', authenticate, requireRole('admin'), async (req, res) => {
  const pending = await Fee.find({ status: { $in: ['pending', 'overdue'] } });
  let created = 0;
  for (const f of pending) {
    const exists = await Notification.findOne({
      userId: f.studentId,
      title: 'Fee reminder',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (exists) continue;
    await Notification.create({
      userId: f.studentId,
      title: 'Fee reminder',
      message: `You have a ${f.status} fee of ${f.amount}. Please clear dues soon.`,
      type: 'fee',
    });
    created++;
  }
  res.json({ remindersCreated: created });
});

router.get('/calendar-events', authenticate, async (req, res) => {
  const holidays = await Holiday.find().sort({ date: 1 });
  const assignmentOr = [{ course: null }, { course: '' }, { course: { $exists: false } }];
  if (req.user.course != null && req.user.year != null) {
    assignmentOr.unshift({ course: req.user.course, year: req.user.year });
  }
  const assignments = await Assignment.find({ $or: assignmentOr }).sort({ dueDate: 1 });

  const events = [
    ...holidays.map((h) => ({ type: 'holiday', title: h.title, date: h.date, id: h._id })),
    ...assignments.map((a) => ({
      type: 'assignment',
      title: a.title,
      date: a.dueDate,
      subject: a.subject,
      id: a._id,
    })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  res.json({ events });
});

router.post(
  '/feedback',
  authenticate,
  [body('rating').isInt({ min: 1, max: 5 }), body('comment').optional().trim(), body('subject').optional().trim()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const f = await Feedback.create({
      fromUser: req.user._id,
      rating: req.body.rating,
      comment: req.body.comment,
      subject: req.body.subject,
    });
    res.status(201).json({ feedback: f });
  }
);

router.post(
  '/mentorship',
  authenticate,
  requireRole('admin'),
  [body('studentId').isMongoId(), body('facultyId').isMongoId(), body('topic').optional().trim()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const m = await Mentorship.create(req.body);
    res.status(201).json({ mentorship: m });
  }
);

router.get('/mentorship/mine', authenticate, async (req, res) => {
  const q =
    req.user.role === 'student'
      ? { studentId: req.user._id }
      : req.user.role === 'faculty'
        ? { facultyId: req.user._id }
        : {};
  const list = await Mentorship.find(q).populate('studentId facultyId', 'name email');
  res.json({ mentorships: list });
});

module.exports = router;
