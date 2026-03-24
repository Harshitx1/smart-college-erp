const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate, requireRole } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const User = require('../models/User');

const router = express.Router();

router.use(authenticate, requireRole('faculty'));

function canTeachSubject(faculty, subject) {
  return faculty.subjects && faculty.subjects.some((s) => s.toLowerCase() === subject.toLowerCase());
}

router.post(
  '/attendance',
  [
    body('studentId').isMongoId(),
    body('subject').trim().notEmpty(),
    body('date').isISO8601(),
    body('status').isIn(['present', 'absent', 'late']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { studentId, subject, date, status } = req.body;
    if (!canTeachSubject(req.user, subject)) {
      return res.status(403).json({ message: 'You are not assigned to this subject' });
    }
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(400).json({ message: 'Invalid student' });
    }

    const doc = await Attendance.findOneAndUpdate(
      { studentId, subject, date: new Date(date) },
      { status, markedBy: req.user._id },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ attendance: doc });
  }
);

router.post(
  '/marks',
  [
    body('studentId').isMongoId(),
    body('subject').trim().notEmpty(),
    body('marks').isFloat({ min: 0 }),
    body('maxMarks').optional().isFloat({ min: 1 }),
    body('examType').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { studentId, subject, marks, maxMarks, examType } = req.body;
    if (!canTeachSubject(req.user, subject)) {
      return res.status(403).json({ message: 'You are not assigned to this subject' });
    }

    const mark = await Mark.create({
      studentId,
      subject,
      marks,
      maxMarks: maxMarks || 100,
      examType: examType || 'internal',
      updatedBy: req.user._id,
    });
    res.status(201).json({ mark });
  }
);

router.get('/subjects', (req, res) => {
  res.json({ subjects: req.user.subjects || [] });
});

router.get('/students', async (req, res) => {
  const students = await User.find({ role: 'student' }).select('name email course year displayId');
  res.json({ students });
});

module.exports = router;
