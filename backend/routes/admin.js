const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { authenticate, requireRole } = require('../middleware/auth');
const User = require('../models/User');
const Timetable = require('../models/Timetable');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Fee = require('../models/Fee');

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/users', async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ users });
});

router.post(
  '/users',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('name').trim().notEmpty(),
    body('role').isIn(['admin', 'student', 'faculty']),
    body('course').optional().trim(),
    body('year').optional().isInt({ min: 1, max: 6 }),
    body('subjects').optional().isArray(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password, name, role, course, year, subjects, displayId } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Email exists' });
    const hash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email,
      password: hash,
      name,
      role,
      course: role === 'student' ? course : undefined,
      year: role === 'student' ? year : undefined,
      subjects: role === 'faculty' ? subjects || [] : [],
      displayId,
    });
    const safe = user.toObject();
    delete safe.password;
    res.status(201).json({ user: safe });
  }
);

router.patch(
  '/users/:id',
  [
    body('name').optional().trim().notEmpty(),
    body('course').optional().trim(),
    body('year').optional().isInt({ min: 1, max: 6 }),
    body('subjects').optional().isArray(),
    body('displayId').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Not found' });
    const { name, course, year, subjects, displayId } = req.body;
    if (name) user.name = name;
    if (user.role === 'student') {
      if (course !== undefined) user.course = course;
      if (year !== undefined) user.year = year;
    }
    if (user.role === 'faculty' && subjects) user.subjects = subjects;
    if (displayId !== undefined) user.displayId = displayId;
    await user.save();
    const safe = user.toObject();
    delete safe.password;
    res.json({ user: safe });
  }
);

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ message: 'Cannot delete self' });
  }
  await User.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.put(
  '/timetable',
  [
    body('course').trim().notEmpty(),
    body('year').isInt({ min: 1, max: 6 }),
    body('entries').isArray(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { course, year, entries } = req.body;
    const tt = await Timetable.findOneAndUpdate(
      { course, year },
      { course, year, entries },
      { upsert: true, new: true }
    );
    res.json({ timetable: tt });
  }
);

router.post(
  '/fees',
  [
    body('studentId').isMongoId(),
    body('amount').isFloat({ min: 0 }),
    body('status').optional().isIn(['paid', 'pending', 'overdue']),
    body('dueDate').optional().isISO8601(),
    body('description').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const fee = await Fee.create(req.body);
    res.status(201).json({ fee });
  }
);

router.get('/fees', async (req, res) => {
  const fees = await Fee.find().populate('studentId', 'name email course').sort({ createdAt: -1 });
  res.json({ fees });
});

router.get('/reports/summary', async (req, res) => {
  const [studentCount, facultyCount, attendanceCount, pendingFees] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'faculty' }),
    Attendance.countDocuments(),
    Fee.countDocuments({ status: 'pending' }),
  ]);
  const avgMarks = await Mark.aggregate([
    { $group: { _id: null, avg: { $avg: '$marks' } } },
  ]);
  res.json({
    studentCount,
    facultyCount,
    attendanceRecords: attendanceCount,
    pendingFeeRecords: pendingFees,
    averageMarks: avgMarks[0]?.avg ?? null,
  });
});

module.exports = router;
