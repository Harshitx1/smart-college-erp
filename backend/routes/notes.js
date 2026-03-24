const express = require('express');
const path = require('path');
const { body, param, query, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const Note = require('../models/Note');
const { uploadNote } = require('../middleware/upload');

const router = express.Router();

/** Public listing could be restricted; here any authenticated user can read */
router.get(
  '/notes/:subject',
  authenticate,
  [param('subject').trim().notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { subject } = req.params;
    const search = req.query.q;
    const q = { subject: new RegExp(`^${subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
    if (search) {
      q.title = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    const notes = await Note.find(q).populate('uploadedBy', 'name email').sort({ createdAt: -1 });
    res.json({ notes });
  }
);

router.get('/notes', authenticate, [query('q').optional().trim()], async (req, res) => {
  const q = {};
  if (req.query.q) q.title = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const notes = await Note.find(q).populate('uploadedBy', 'name email').sort({ createdAt: -1 }).limit(100);
  res.json({ notes });
});

router.post(
  '/upload-note',
  authenticate,
  uploadNote.single('file'),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'File required' });
      const { subject, title } = req.body;
      if (!subject || !title) {
        return res.status(400).json({ message: 'subject and title required' });
      }
      if (req.user.role === 'faculty') {
        const teaches = req.user.subjects?.some(
          (s) => s.toLowerCase() === String(subject).toLowerCase()
        );
        if (!teaches) return res.status(403).json({ message: 'Cannot upload for this subject' });
      } else if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Only faculty or admin can upload' });
      }

      const fileUrl = `/uploads/notes/${req.file.filename}`;
      const note = await Note.create({
        subject: subject.trim(),
        title: title.trim(),
        fileUrl,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        uploadedBy: req.user._id,
      });
      await note.populate('uploadedBy', 'name email');
      res.status(201).json({ note });
    } catch (e) {
      console.error(e);
      res.status(400).json({ message: e.message || 'Upload failed' });
    }
  }
);

router.delete('/note/:id', authenticate, [param('id').isMongoId()], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const note = await Note.findById(req.params.id);
  if (!note) return res.status(404).json({ message: 'Not found' });
  const owner = note.uploadedBy.toString() === req.user._id.toString();
  if (!owner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  await Note.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.post('/note/:id/bookmark', authenticate, [param('id').isMongoId()], async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) return res.status(404).json({ message: 'Not found' });
  const uid = req.user._id;
  const idx = note.bookmarkedBy.map(String).indexOf(uid.toString());
  if (idx >= 0) note.bookmarkedBy.splice(idx, 1);
  else note.bookmarkedBy.push(uid);
  await note.save();
  res.json({ bookmarked: idx < 0, note });
});

router.post(
  '/note/:id/summarize',
  authenticate,
  [param('id').isMongoId()],
  async (req, res) => {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Not found' });
    const summary = `[Demo] Summary for "${note.title}" (${note.subject}): key topics are outlined in the attached document. Full AI summarization would parse PDF text server-side.`;
    res.json({ summary });
  }
);

module.exports = router;
