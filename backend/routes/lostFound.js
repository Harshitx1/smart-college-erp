const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const LostItem = require('../models/LostItem');
const { uploadLostImage } = require('../middleware/upload');

function emitNewItem(req, item) {
  const io = req.app.get('io');
  if (io) {
    io.emit('new_lost_item', {
      id: String(item._id),
      title: item.title,
      location: item.location,
      date: item.date,
      imageUrl: item.imageUrl,
      description: item.description,
      contact: item.contact,
      status: item.status,
    });
  }
}

const router = express.Router();

router.post(
  '/report-item',
  authenticate,
  uploadLostImage.single('image'),
  [
    body('title').trim().notEmpty(),
    body('description').optional().trim(),
    body('location').optional().trim(),
    body('contact').trim().notEmpty(),
    body('status').optional().isIn(['lost', 'found']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, description, location, contact, status } = req.body;
    let imageUrl;
    if (req.file) imageUrl = `/uploads/lost-found/${req.file.filename}`;

    const item = await LostItem.create({
      title,
      description,
      location,
      contact,
      date: new Date(),
      imageUrl,
      status: status || 'lost',
      reportedBy: req.user._id,
    });

    emitNewItem(req, item);
    res.status(201).json({ item });
  }
);

router.get('/all-items', authenticate, async (req, res) => {
  const items = await LostItem.find().sort({ createdAt: -1 }).limit(200);
  res.json({ items });
});

router.get('/latest-item', authenticate, async (req, res) => {
  const item = await LostItem.findOne().sort({ createdAt: -1 });
  res.json({ item });
});

router.put('/mark-found/:id', authenticate, [param('id').isMongoId()], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const item = await LostItem.findByIdAndUpdate(
    req.params.id,
    { status: 'found' },
    { new: true }
  );
  if (!item) return res.status(404).json({ message: 'Not found' });
  res.json({ item });
});

module.exports = router;
