const express = require('express');
const monitorController = require('../controllers/monitorController');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);
router.post('/:id', monitorController.checkNow);
router.get('/history', monitorController.history);
router.get('/history/:endpointId', monitorController.endpointHistory);

module.exports = router;
