const express = require('express');
const endpointController = require('../controllers/endpointController');
const { authMiddleware, validate } = require('../middleware/auth');
const { createEndpointRules, updateEndpointRules } = require('../middleware/validate');

const router = express.Router();

router.use(authMiddleware);
router.post('/', validate(createEndpointRules), endpointController.createEndpoint);
router.get('/', endpointController.listEndpoints);
router.get('/:id', endpointController.getEndpoint);
router.put('/:id', validate(updateEndpointRules), endpointController.updateEndpoint);
router.delete('/:id', endpointController.deleteEndpoint);

module.exports = router;
