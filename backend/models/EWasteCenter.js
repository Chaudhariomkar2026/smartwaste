const mongoose = require('mongoose');

const ewasteCenterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number] // [longitude, latitude]
  },
  phone: String,
  email: String,
  website: String,
  acceptedTypes: [{
    type: String,
    enum: ['mobiles', 'laptops', 'computers', 'tvs', 'batteries', 'appliances', 'cables', 'printers', 'cameras', 'all']
  }],
  timings: {
    open: { type: String, default: '09:00' },
    close: { type: String, default: '18:00' },
    days: { type: String, default: 'Mon-Sat' }
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 4
  },
  isVerified: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  certifications: [String],
  description: String
}, { timestamps: true });

ewasteCenterSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('EWasteCenter', ewasteCenterSchema);
