const endpointService = require('../services/endpointService');
const { ApiError, asyncHandler } = require('../utils/ApiError');

const createEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await endpointService.createEndpoint(req.userId, req.body);
  res.status(201).json({ success: true, data: { endpoint } });
});

const listEndpoints = asyncHandler(async (req, res) => {
  const endpoints = await endpointService.listEndpoints(req.userId, req.query);
  res.json({ success: true, data: { endpoints, count: endpoints.length } });
});

const getEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await endpointService.getOwnedEndpoint(req.userId, req.params.id);
  res.json({ success: true, data: { endpoint } });
});

const updateEndpoint = asyncHandler(async (req, res) => {
  if (!req.body || Object.keys(req.body).length === 0) {
    throw new ApiError(400, 'No fields to update');
  }
  const endpoint = await endpointService.updateEndpoint(req.userId, req.params.id, req.body);
  res.json({ success: true, data: { endpoint } });
});

const deleteEndpoint = asyncHandler(async (req, res) => {
  await endpointService.deleteEndpoint(req.userId, req.params.id);
  res.json({ success: true, data: null, message: 'Endpoint deleted' });
});

module.exports = { createEndpoint, listEndpoints, getEndpoint, updateEndpoint, deleteEndpoint };
