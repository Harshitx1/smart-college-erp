const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema(
  {
    course: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    entries: [
      {
        day: { type: String, required: true },
        slot: { type: String, required: true },
        subject: { type: String, required: true },
        room: { type: String, trim: true },
        facultyName: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

timetableSchema.index({ course: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Timetable', timetableSchema);
