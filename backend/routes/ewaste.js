const express = require('express');
const router = express.Router();
const EWasteCenter = require('../models/EWasteCenter');
const { protect } = require('../middleware/auth');

// GET /api/ewaste/nearby?lat=&lng=&radius=
router.get('/nearby', protect, async (req, res) => {
  try {
    const { lat, lng, radius = 10000 } = req.query; // radius in meters, default 10km
    if (!lat || !lng) return res.status(400).json({ success: false, message: 'lat and lng are required' });

    const centers = await EWasteCenter.find({
      isActive: true,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(radius)
        }
      }
    }).limit(20);

    res.json({ success: true, centers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/ewaste/all
router.get('/all', async (req, res) => {
  try {
    const centers = await EWasteCenter.find({ isActive: true });
    res.json({ success: true, centers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
