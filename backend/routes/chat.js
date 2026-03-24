const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { answerChat } = require('../utils/chatEngine');

const router = express.Router();

router.post(
  '/chat',
  authenticate,
  [body('message').trim().notEmpty().isLength({ max: 2000 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { reply, intent, source } = await answerChat(req.body.message, req.user);
      res.json({ reply, intent, source });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Chat failed' });
    }
  }
);

module.exports = router;
