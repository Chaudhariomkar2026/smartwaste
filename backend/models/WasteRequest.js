const mongoose = require('mongoose');

const wasteRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['general', 'ewaste', 'recyclable', 'hazardous', 'bulk'],
    required: true,
    default: 'general'
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  photos: [{
    type: String // file paths
  }],
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    },
    address: {
      type: String,
      required: true
    },
    society: String,
    landmark: String
  },
  weight: {
    type: Number, // estimated weight in kg
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  cluster: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cluster',
    default: null
  },
  assignedTo: {
    type: String, // driver/truck name
    default: null
  },
  scheduledDate: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  adminNotes: {
    type: String,
    default: null
  },
  userNotes: {
    type: String,
    default: null
  }
}, { timestamps: true });

// Geospatial index
wasteRequestSchema.index({ location: '2dsphere' });
wasteRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('WasteRequest', wasteRequestSchema);
