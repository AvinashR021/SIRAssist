const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/smartSearchController');

const router = express.Router();
router.post('/', verifyToken, createRateLimiter({ windowMs: 60 * 1000, max: 30 }), controller.search);

module.exports = router;
