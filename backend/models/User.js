const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'student', 'faculty'], required: true },
    name: { type: String, required: true, trim: true },
    course: { type: String, trim: true },
    year: { type: Number, min: 1, max: 6 },
    subjects: [{ type: String, trim: true }],
    displayId: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
