const mongoose = require('mongoose');

const markSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true },
    marks: { type: Number, required: true },
    maxMarks: { type: Number, default: 100 },
    examType: { type: String, trim: true, default: 'internal' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

markSchema.index({ studentId: 1, subject: 1, examType: 1 });

module.exports = mongoose.model('Mark', markSchema);
