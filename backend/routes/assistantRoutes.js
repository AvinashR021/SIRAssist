const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/assistantController');

const router = express.Router();
const assistantLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30, message: 'Too many assistant requests. Please wait a moment and try again.' });

router.post('/chat', verifyToken, assistantLimiter, controller.chat);

module.exports = router;
