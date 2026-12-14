const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);
router.get('/stats', dashboardController.stats);
router.get('/activity', dashboardController.activity);
router.get('/response-time-history', dashboardController.responseTimeHistory);

module.exports = router;
