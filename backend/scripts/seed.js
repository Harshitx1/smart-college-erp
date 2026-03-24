/**
 * Optional seed: creates admin + sample student/faculty and demo data.
 * Run from backend: npm run seed  (requires MongoDB; uses MONGODB_URI or DB_URL)
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Timetable = require('../models/Timetable');
const Holiday = require('../models/Holiday');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');

async function run() {
  const uri =
    process.env.MONGODB_URI ||
    process.env.DB_URL ||
    'mongodb://127.0.0.1:27017/smart_college_erp';
  await mongoose.connect(uri);
  console.log('Connected');

  const emailAdmin = 'admin@college.edu';
  if (!(await User.findOne({ email: emailAdmin }))) {
    await User.create({
      email: emailAdmin,
      password: await bcrypt.hash('Admin12345', 12),
      name: 'System Admin',
      role: 'admin',
    });
    console.log('Admin:', emailAdmin, '/ Admin12345');
  }

  let student = await User.findOne({ email: 'student@college.edu' });
  if (!student) {
    student = await User.create({
      email: 'student@college.edu',
      password: await bcrypt.hash('Student123', 12),
      name: 'Demo Student',
      role: 'student',
      course: 'B.Tech CSE',
      year: 2,
    });
    console.log('Student: student@college.edu / Student123');
  }

  let faculty = await User.findOne({ email: 'faculty@college.edu' });
  if (!faculty) {
    faculty = await User.create({
      email: 'faculty@college.edu',
      password: await bcrypt.hash('Faculty123', 12),
      name: 'Demo Faculty',
      role: 'faculty',
      subjects: ['DBMS', 'OS', 'CN', 'AI'],
    });
    console.log('Faculty: faculty@college.edu / Faculty123');
  }

  await Timetable.findOneAndUpdate(
    { course: 'B.Tech CSE', year: 2 },
    {
      course: 'B.Tech CSE',
      year: 2,
      entries: [
        { day: 'Monday', slot: '09:00-10:00', subject: 'DBMS', room: 'A-101', facultyName: 'Demo Faculty' },
        { day: 'Monday', slot: '10:00-11:00', subject: 'OS', room: 'A-102', facultyName: 'Demo Faculty' },
        { day: 'Tuesday', slot: '09:00-10:00', subject: 'CN', room: 'Lab-1', facultyName: 'Demo Faculty' },
        { day: 'Wednesday', slot: '11:00-12:00', subject: 'AI', room: 'A-201', facultyName: 'Demo Faculty' },
      ],
    },
    { upsert: true }
  );

  await Holiday.create({
    title: 'Independence Day',
    date: new Date(new Date().getFullYear(), 7, 15),
    description: 'National holiday',
  });

  const feeExists = await Fee.findOne({ studentId: student._id });
  if (!feeExists) {
    await Fee.create({
      studentId: student._id,
      amount: 45000,
      status: 'pending',
      dueDate: new Date(Date.now() + 7 * 864e5),
      description: 'Semester tuition',
    });
  }

  const attCount = await Attendance.countDocuments({ studentId: student._id });
  if (attCount === 0) {
    await Attendance.insertMany([
      { studentId: student._id, subject: 'DBMS', date: new Date(), status: 'present', markedBy: faculty._id },
      { studentId: student._id, subject: 'OS', date: new Date(Date.now() - 864e5), status: 'present', markedBy: faculty._id },
    ]);
  }

  const markCount = await Mark.countDocuments({ studentId: student._id });
  if (markCount === 0) {
    await Mark.insertMany([
      { studentId: student._id, subject: 'DBMS', marks: 82, maxMarks: 100, updatedBy: faculty._id },
      { studentId: student._id, subject: 'OS', marks: 76, maxMarks: 100, updatedBy: faculty._id },
    ]);
  }

  console.log('Seed complete.');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
