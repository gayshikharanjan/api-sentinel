const mongoose = require('mongoose');
const Endpoint = require('../models/Endpoint');
const MonitoringLog = require('../models/MonitoringLog');
const { ApiError } = require('../utils/ApiError');

function assertValidId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid endpoint id: ${id}`);
  }
}

async function getOwnedEndpoint(userId, id) {
  assertValidId(id);
  const endpoint = await Endpoint.findOne({ _id: id, userId });
  if (!endpoint) throw new ApiError(404, 'Endpoint not found');
  return endpoint;
}

async function createEndpoint(userId, data) {
  const endpoint = new Endpoint({
    userId,
    name: data.name,
    url: data.url,
    method: (data.method || 'GET').toUpperCase(),
    description: data.description || '',
    expectedStatusCode:
      data.expectedStatusCode === undefined || data.expectedStatusCode === '' || data.expectedStatusCode === null
        ? null
        : Number(data.expectedStatusCode),
    allowWriteMethod: data.allowWriteMethod === true,
    currentStatus: 'unknown',
  });
  return endpoint.save();
}

async function listEndpoints(userId, query = {}) {
  const filter = { userId };
  if (query.search && String(query.search).trim()) {
    filter.name = { $regex: String(query.search).trim(), $options: 'i' };
  }
  if (query.status && ['healthy', 'unhealthy', 'unknown'].includes(query.status)) {
    filter.currentStatus = query.status;
  }
  if (query.method && Endpoint.HTTP_METHODS.includes(String(query.method).toUpperCase())) {
    filter.method = String(query.method).toUpperCase();
  }
  return Endpoint.find(filter).sort({ createdAt: -1 });
}

async function updateEndpoint(userId, id, data) {
  const endpoint = await getOwnedEndpoint(userId, id);
  const allowed = ['name', 'url', 'method', 'description', 'expectedStatusCode', 'allowWriteMethod'];
  for (const field of allowed) {
    if (data[field] !== undefined) {
      endpoint[field] =
        field === 'method' ? String(data[field]).toUpperCase()
        : field === 'expectedStatusCode' && (data[field] === '' || data[field] === null)
          ? null
          : data[field];
    }
  }
  return endpoint.save();
}

async function deleteEndpoint(userId, id) {
  const endpoint = await getOwnedEndpoint(userId, id);
  await MonitoringLog.deleteMany({ endpointId: endpoint._id });
  await Endpoint.deleteOne({ _id: endpoint._id });
  return endpoint;
}

module.exports = {
  assertValidId,
  getOwnedEndpoint,
  createEndpoint,
  listEndpoints,
  updateEndpoint,
  deleteEndpoint,
};
