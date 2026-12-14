const mongoose = require('mongoose');

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const endpointSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 200 },
    url: { type: String, required: [true, 'URL is required'], maxlength: 2048 },
    method: { type: String, enum: HTTP_METHODS, default: 'GET' },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    // Optional. When set, that exact status code is the success criterion.
    // When unset, any 2xx response counts as healthy.
    expectedStatusCode: {
      type: Number,
      default: null,
      min: 100,
      max: 599,
    },
    // Safe monitoring default: the configured HTTP method is NOT sent for
    // write methods (POST/PUT/PATCH/DELETE) unless the user explicitly
    // opts in, because those methods may modify the target service.
    allowWriteMethod: { type: Boolean, default: false },
    currentStatus: {
      type: String,
      enum: ['healthy', 'unhealthy', 'unknown'],
      default: 'unknown',
      index: true,
    },
    lastCheckedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

endpointSchema.index({ userId: 1, createdAt: -1 });
endpointSchema.index({ userId: 1, currentStatus: 1 });

const Endpoint = mongoose.models.Endpoint || mongoose.model('Endpoint', endpointSchema);
Endpoint.HTTP_METHODS = HTTP_METHODS;

module.exports = Endpoint;
