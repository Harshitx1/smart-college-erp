const mongoose = require('mongoose');

const lostItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    location: { type: String, trim: true },
    date: { type: Date, default: Date.now },
    contact: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    status: { type: String, enum: ['lost', 'found'], default: 'lost' },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LostItem', lostItemSchema);
