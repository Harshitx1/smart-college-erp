const path = require('path');
const fs = require('fs');
const multer = require('multer');

const notesDir = path.join(__dirname, '..', 'uploads', 'notes');
const lostDir = path.join(__dirname, '..', 'uploads', 'lost-found');

[notesDir, lostDir].forEach((d) => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

const allowedNoteMimes = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/png',
  'image/jpeg',
]);

const allowedImageMimes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function noteStorage(subdir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, subdir),
    filename: (_req, file, cb) => {
      const safe = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      cb(null, safe);
    },
  });
}

function fileFilterNotes(_req, file, cb) {
  if (allowedNoteMimes.has(file.mimetype)) cb(null, true);
  else cb(new Error('Invalid file type for notes'), false);
}

function fileFilterImage(_req, file, cb) {
  if (allowedImageMimes.has(file.mimetype)) cb(null, true);
  else cb(new Error('Invalid image type'), false);
}

const uploadNote = multer({
  storage: noteStorage(notesDir),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: fileFilterNotes,
});

const uploadLostImage = multer({
  storage: noteStorage(lostDir),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilterImage,
});

module.exports = { uploadNote, uploadLostImage, notesDir, lostDir };
