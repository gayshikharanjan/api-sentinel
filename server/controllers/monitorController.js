const monitoringService = require('../services/monitoringService');
const { asyncHandler } = require('../utils/ApiError');

const checkNow = asyncHandler(async (req, res) => {
  const { log, endpoint } = await monitoringService.runCheck(req.userId, req.params.id);
  res.json({ success: true, data: { log, endpoint } });
});

const history = asyncHandler(async (req, res) => {
  const data = await monitoringService.listHistory(req.userId, req.query);
  res.json({ success: true, data });
});

const endpointHistory = asyncHandler(async (req, res) => {
  const data = await monitoringService.getEndpointHistory(req.userId, req.params.endpointId, req.query);
  res.json({ success: true, data });
});

module.exports = { checkNow, history, endpointHistory };
