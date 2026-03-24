const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { signToken } = require('../utils/token');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/signup',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password min 8 characters'),
    body('name').trim().notEmpty(),
    body('role').isIn(['admin', 'student', 'faculty']),
    body('course').optional().trim(),
    body('year').optional().isInt({ min: 1, max: 6 }),
    body('subjects').optional().isArray(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password, name, role, course, year, subjects } = req.body;
    try {
      const exists = await User.findOne({ email });
      if (exists) return res.status(409).json({ message: 'Email already registered' });

      if (role === 'student' && (!course || !year)) {
        return res.status(400).json({ message: 'Students require course and year' });
      }
      if (role === 'faculty' && (!subjects || !subjects.length)) {
        return res.status(400).json({ message: 'Faculty require at least one subject' });
      }

      const hash = await bcrypt.hash(password, 12);
      const user = await User.create({
        email,
        password: hash,
        name,
        role,
        course: role === 'student' ? course : undefined,
        year: role === 'student' ? year : undefined,
        subjects: role === 'faculty' ? subjects : [],
      });

      const token = signToken(user);
      const safe = user.toObject();
      delete safe.password;
      res.status(201).json({ token, user: safe });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Signup failed' });
    }
  }
);

router.post(
  '/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email }).select('+password');
      if (!user) return res.status(401).json({ message: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

      const token = signToken(user);
      const safe = user.toObject();
      delete safe.password;
      res.json({ token, user: safe });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Login failed' });
    }
  }
);

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
