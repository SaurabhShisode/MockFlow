const mongoose = require('mongoose');

const mockSchema = new mongoose.Schema({
  path: {
    type: String,
    required: true,
    trim: true
  },
  method: {
    type: String,
    required: true,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    uppercase: true
  },
  status: {
    type: Number,
    required: true,
    default: 200
  },
  response: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  delay: {
    type: Number,
    default: 0,
    min: 0
  },
  // Percentage of requests that answer with failStatus instead of the response.
  failRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  failStatus: {
    type: Number,
    default: 503,
    min: 400,
    max: 599
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastAccessed: {
    type: Date,
    default: Date.now
  },
  accessCount: {
    type: Number,
    default: 0
  },
  isDynamic: {
    type: Boolean,
    default: false
  },
  collectionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
    default: null
  },
  userId: {
    type: String,
    required: true,
    index: true
  }
});

mockSchema.index({ path: 1, method: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Mock', mockSchema);
