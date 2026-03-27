const mongoose = require('mongoose');

const clusterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  centerPoint: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number] // [longitude, latitude]
  },
  requests: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WasteRequest'
  }],
  area: {
    type: String // area name / zone
  },
  radius: {
    type: Number, // radius in meters
    default: 500
  },
  status: {
    type: String,
    enum: ['active', 'dispatched', 'completed', 'cancelled'],
    default: 'active'
  },
  assignedTruck: {
    type: String,
    default: null
  },
  driver: {
    type: String,
    default: null
  },
  optimizedRoute: {
    waypoints: [{
      coordinates: [Number],
      address: String,
      requestId: mongoose.Schema.Types.ObjectId
    }],
    totalDistance: Number, // km
    estimatedTime: Number, // minutes
    estimatedCost: Number  // ₹
  },
  scheduledDate: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  notes: String
}, { timestamps: true });

clusterSchema.index({ centerPoint: '2dsphere' });

module.exports = mongoose.model('Cluster', clusterSchema);
