const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Fee = require('../models/Fee');
const Timetable = require('../models/Timetable');
const Assignment = require('../models/Assignment');

const router = express.Router();

router.use(authenticate, requireRole('student'));

router.get('/profile', (req, res) => {
  const u = req.user.toObject();
  delete u.password;
  res.json({ profile: u });
});

router.get('/attendance', async (req, res) => {
  const list = await Attendance.find({ studentId: req.user._id }).sort({ date: -1 }).limit(200);
  res.json({ attendance: list });
});

router.get('/attendance-analytics', async (req, res) => {
  const list = await Attendance.find({ studentId: req.user._id });
  const bySubject = {};
  list.forEach((a) => {
    if (!bySubject[a.subject]) bySubject[a.subject] = { present: 0, absent: 0, late: 0, total: 0 };
    const bucket = bySubject[a.subject];
    bucket.total++;
    if (a.status === 'present') bucket.present++;
    else if (a.status === 'late') {
      bucket.late++;
      bucket.present++;
    } else bucket.absent++;
  });
  res.json({ bySubject, rawCount: list.length });
});

router.get('/marks', async (req, res) => {
  const marks = await Mark.find({ studentId: req.user._id }).sort({ updatedAt: -1 });
  res.json({ marks });
});

router.get('/performance-analytics', async (req, res) => {
  const marks = await Mark.find({ studentId: req.user._id });
  const bySubject = marks.map((m) => ({
    subject: m.subject,
    percentage: Math.round((m.marks / (m.maxMarks || 100)) * 100),
    marks: m.marks,
    max: m.maxMarks || 100,
  }));
  res.json({ bySubject });
});

router.get('/fees', async (req, res) => {
  const fees = await Fee.find({ studentId: req.user._id }).sort({ dueDate: 1 });
  res.json({ fees });
});

router.get('/timetable', async (req, res) => {
  if (!req.user.course || !req.user.year) {
    return res.json({ timetable: null, message: 'Course/year not set' });
  }
  const tt = await Timetable.findOne({ course: req.user.course, year: req.user.year });
  res.json({ timetable: tt });
});

router.get('/assignments', async (req, res) => {
  let q = {};
  if (req.user.course != null && req.user.year != null) {
    q = {
      $or: [
        { course: req.user.course, year: req.user.year },
        { course: null },
        { course: '' },
      ],
    };
  } else {
    q = { $or: [{ course: null }, { course: '' }, { course: { $exists: false } }] };
  }
  const items = await Assignment.find(q).sort({ dueDate: 1 }).limit(50);
  res.json({ assignments: items });
});

module.exports = router;
