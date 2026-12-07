const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/translationController');

const router = express.Router();
router.post('/', verifyToken, createRateLimiter({ windowMs: 60 * 1000, max: 30 }), controller.translate);

module.exports = router;
