const MonitoringLog = require('../models/MonitoringLog');
const endpointService = require('./endpointService');
const { checkEndpointHealth } = require('./monitorService');

/**
 * Monitoring recording logic: run one check, persist a MonitoringLog,
 * and update the endpoint's current status / lastCheckedAt.
 */
async function runCheck(userId, endpointId, options = {}) {
  const endpoint = await endpointService.getOwnedEndpoint(userId, endpointId);
  const result = await checkEndpointHealth(endpoint, options);

  const log = await MonitoringLog.create({
    userId,
    endpointId: endpoint._id,
    statusCode: result.statusCode,
    responseTime: result.responseTime,
    isHealthy: result.isHealthy,
    errorMessage: result.errorMessage,
    checkedAt: new Date(),
  });

  endpoint.currentStatus = result.isHealthy ? 'healthy' : 'unhealthy';
  endpoint.lastCheckedAt = log.checkedAt;
  await endpoint.save();

  return { log, endpoint };
}

function paginationParams(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

async function listHistory(userId, query = {}) {
  const { page, limit, skip } = paginationParams(query);
  const filter = { userId };
  if (query.endpointId) {
    endpointService.assertValidId(query.endpointId);
    filter.endpointId = query.endpointId;
  }
  if (query.status === 'healthy') filter.isHealthy = true;
  if (query.status === 'unhealthy') filter.isHealthy = false;

  const [logs, total] = await Promise.all([
    MonitoringLog.find(filter)
      .populate('endpointId', 'name')
      .sort({ checkedAt: -1 })
      .skip(skip)
      .limit(limit),
    MonitoringLog.countDocuments(filter),
  ]);
  return {
    logs: logs.map((log) => ({
      ...log.toObject(),
      endpointName: log.endpointId ? log.endpointId.name : 'Deleted endpoint',
    })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

async function getEndpointHistory(userId, endpointId, query = {}) {
  const endpoint = await endpointService.getOwnedEndpoint(userId, endpointId);
  const { page, limit, skip } = paginationParams(query);
  const filter = { endpointId: endpoint._id, userId };
  if (query.status === 'healthy') filter.isHealthy = true;
  if (query.status === 'unhealthy') filter.isHealthy = false;
  const [logs, total] = await Promise.all([
    MonitoringLog.find(filter).sort({ checkedAt: -1 }).skip(skip).limit(limit),
    MonitoringLog.countDocuments(filter),
  ]);
  return { logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

module.exports = { runCheck, listHistory, getEndpointHistory };
