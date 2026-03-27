const express = require('express');
const router = express.Router();
const WasteRequest = require('../models/WasteRequest');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// POST /api/requests - Create new waste pickup request
router.post('/', protect, upload.array('photos', 5), async (req, res) => {
  try {
    const { type, description, address, latitude, longitude, society, landmark, weight, userNotes } = req.body;

    if (!latitude || !longitude || !address) {
      return res.status(400).json({ success: false, message: 'Location is required' });
    }

    const photos = req.files ? req.files.map(f => `/uploads/requests/${f.filename}`) : [];

    const request = await WasteRequest.create({
      user: req.user._id,
      type: type || 'general',
      description,
      photos,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
        address,
        society,
        landmark
      },
      weight: weight ? parseFloat(weight) : null,
      userNotes
    });

    await request.populate('user', 'name email phone');
    res.status(201).json({ success: true, request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/requests/my - Get current user's requests
router.get('/my', protect, async (req, res) => {
  try {
    const requests = await WasteRequest.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('cluster', 'name status optimizedRoute scheduledDate');
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/requests/:id - Get single request
router.get('/:id', protect, async (req, res) => {
  try {
    const request = await WasteRequest.findOne({ _id: req.params.id, user: req.user._id })
      .populate('cluster', 'name status optimizedRoute scheduledDate assignedTruck driver');
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.json({ success: true, request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/requests/:id - Cancel request
router.delete('/:id', protect, async (req, res) => {
  try {
    const request = await WasteRequest.findOne({ _id: req.params.id, user: req.user._id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending requests can be cancelled' });
    }
    request.status = 'cancelled';
    await request.save();
    res.json({ success: true, message: 'Request cancelled' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
