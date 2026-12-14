const Endpoint = require('../models/Endpoint');
const MonitoringLog = require('../models/MonitoringLog');
const { asyncHandler } = require('../utils/ApiError');

const stats = asyncHandler(async (req, res) => {
  const userId = req.userId;

  const [totalEndpoints, healthyCount, failedCount, unknownCount, avg, distribution, recentFailures] =
    await Promise.all([
      Endpoint.countDocuments({ userId }),
      Endpoint.countDocuments({ userId, currentStatus: 'healthy' }),
      Endpoint.countDocuments({ userId, currentStatus: 'unhealthy' }),
      Endpoint.countDocuments({ userId, currentStatus: 'unknown' }),
      MonitoringLog.aggregate([
        { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(String(userId)), responseTime: { $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$responseTime' } } },
      ]),
      Endpoint.aggregate([
        { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(String(userId)) } },
        { $group: { _id: '$currentStatus', value: { $sum: 1 } } },
      ]),
      MonitoringLog.find({ userId, isHealthy: false }).sort({ checkedAt: -1 }).limit(5).populate('endpointId', 'name url method'),
    ]);

  const statusDistribution = { healthy: 0, unhealthy: 0, unknown: 0 };
  for (const row of distribution) statusDistribution[row._id] = row.value;

  res.json({
    success: true,
    data: {
      totalEndpoints,
      healthyCount,
      failedCount,
      unknownCount,
      avgResponseTime: avg[0] ? Math.round(avg[0].avg * 100) / 100 : 0,
      statusDistribution,
      recentFailures: recentFailures.map((l) => ({
        _id: l._id,
        endpointId: l.endpointId ? l.endpointId._id : null,
        endpointName: l.endpointId ? l.endpointId.name : 'Deleted endpoint',
        url: l.endpointId ? l.endpointId.url : null,
        statusCode: l.statusCode,
        responseTime: l.responseTime,
        errorMessage: l.errorMessage,
        checkedAt: l.checkedAt,
      })),
    },
  });
});

const activity = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const logs = await MonitoringLog.find({ userId: req.userId })
    .sort({ checkedAt: -1 })
    .limit(limit)
    .populate('endpointId', 'name url method');
  res.json({
    success: true,
    data: {
      activity: logs.map((l) => ({
        _id: l._id,
        endpointId: l.endpointId ? l.endpointId._id : null,
        endpointName: l.endpointId ? l.endpointId.name : 'Deleted endpoint',
        url: l.endpointId ? l.endpointId.url : null,
        method: l.endpointId ? l.endpointId.method : null,
        statusCode: l.statusCode,
        responseTime: l.responseTime,
        isHealthy: l.isHealthy,
        errorMessage: l.errorMessage,
        checkedAt: l.checkedAt,
      })),
    },
  });
});

const responseTimeHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
  const logs = await MonitoringLog.find({ userId: req.userId, responseTime: { $ne: null } })
    .sort({ checkedAt: -1 })
    .limit(limit)
    .populate('endpointId', 'name');
  res.json({
    success: true,
    data: {
      history: logs.map((l) => ({
        _id: l._id,
        endpointName: l.endpointId ? l.endpointId.name : 'Deleted endpoint',
        responseTime: l.responseTime,
        isHealthy: l.isHealthy,
        statusCode: l.statusCode,
        checkedAt: l.checkedAt,
      })),
    },
  });
});

module.exports = { stats, activity, responseTimeHistory };
