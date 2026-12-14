const mongoose = require('mongoose');

const monitoringLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    endpointId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Endpoint',
      required: true,
      index: true,
    },
    statusCode: { type: Number, default: null },
    responseTime: { type: Number, default: null },
    isHealthy: { type: Boolean, default: false },
    errorMessage: { type: String, default: null },
    checkedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

monitoringLogSchema.index({ endpointId: 1, checkedAt: -1 });
monitoringLogSchema.index({ userId: 1, checkedAt: -1 });

module.exports = mongoose.models.MonitoringLog || mongoose.model('MonitoringLog', monitoringLogSchema);
