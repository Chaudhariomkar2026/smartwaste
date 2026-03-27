const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const WasteRequest = require('../models/WasteRequest');
const Cluster = require('../models/Cluster');
const EWasteCenter = require('../models/EWasteCenter');
const { adminOnly } = require('../middleware/auth');
const { clusterRequests } = require('../utils/clustering');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1d' });

// POST /api/admin/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, role: 'admin' }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    }
    const token = signToken(user._id);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: 'admin' } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/setup - Create first admin (run once)
router.post('/setup', async (req, res) => {
  try {
    const count = await User.countDocuments({ role: 'admin' });
    if (count > 0) return res.status(400).json({ success: false, message: 'Admin already exists' });
    const { name, email, password } = req.body;
    const admin = await User.create({ name, email, password, role: 'admin' });
    res.status(201).json({ success: true, message: 'Admin created', admin: { id: admin._id, email: admin.email } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/dashboard - Stats
router.get('/dashboard', adminOnly, async (req, res) => {
  try {
    const [totalRequests, pendingRequests, completedRequests, totalUsers, totalClusters, activeClusters] = await Promise.all([
      WasteRequest.countDocuments(),
      WasteRequest.countDocuments({ status: 'pending' }),
      WasteRequest.countDocuments({ status: 'completed' }),
      User.countDocuments({ role: 'user' }),
      Cluster.countDocuments(),
      Cluster.countDocuments({ status: { $in: ['active', 'dispatched'] } })
    ]);

    const recentRequests = await WasteRequest.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name email');

    res.json({
      success: true,
      stats: { totalRequests, pendingRequests, completedRequests, totalUsers, totalClusters, activeClusters },
      recentRequests
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/requests - All requests with filters
router.get('/requests', adminOnly, async (req, res) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;

    const requests = await WasteRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'name email phone')
      .populate('cluster', 'name status');

    const total = await WasteRequest.countDocuments(filter);
    res.json({ success: true, requests, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/admin/requests/:id - Update request status
router.put('/requests/:id', adminOnly, async (req, res) => {
  try {
    const { status, assignedTo, scheduledDate, adminNotes, priority } = req.body;
    const update = {};
    if (status) update.status = status;
    if (assignedTo) update.assignedTo = assignedTo;
    if (scheduledDate) update.scheduledDate = scheduledDate;
    if (adminNotes) update.adminNotes = adminNotes;
    if (priority) update.priority = priority;
    if (status === 'completed') update.completedAt = new Date();

    const request = await WasteRequest.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('user', 'name email phone');
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.json({ success: true, request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/cluster - Auto-cluster pending requests
router.post('/cluster', adminOnly, async (req, res) => {
  try {
    // Get all pending requests not yet clustered
    const pendingRequests = await WasteRequest.find({
      status: 'pending',
      cluster: null
    });

    if (pendingRequests.length === 0) {
      return res.json({ success: true, message: 'No pending requests to cluster', clusters: [] });
    }

    // Delete old active clusters that have no dispatched requests
    await Cluster.deleteMany({ status: 'active' });
    await WasteRequest.updateMany({ status: 'pending' }, { cluster: null });

    // Run clustering algorithm
    const clusterData = clusterRequests(pendingRequests);

    // Save clusters to DB
    const savedClusters = [];
    for (const cData of clusterData) {
      const cluster = await Cluster.create(cData);

      // Update requests with cluster reference
      await WasteRequest.updateMany(
        { _id: { $in: cData.requests } },
        { cluster: cluster._id, status: 'assigned' }
      );

      savedClusters.push(cluster);
    }

    res.json({
      success: true,
      message: `Created ${savedClusters.length} clusters from ${pendingRequests.length} requests`,
      clusters: savedClusters
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/clusters - Get all clusters
router.get('/clusters', adminOnly, async (req, res) => {
  try {
    const clusters = await Cluster.find()
      .sort({ createdAt: -1 })
      .populate({
        path: 'requests',
        populate: { path: 'user', select: 'name email phone' }
      });
    res.json({ success: true, clusters });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/admin/clusters/:id - Update cluster
router.put('/clusters/:id', adminOnly, async (req, res) => {
  try {
    const { status, assignedTruck, driver, scheduledDate, notes } = req.body;
    const update = {};
    if (status) update.status = status;
    if (assignedTruck) update.assignedTruck = assignedTruck;
    if (driver) update.driver = driver;
    if (scheduledDate) update.scheduledDate = scheduledDate;
    if (notes) update.notes = notes;
    if (status === 'completed') {
      update.completedAt = new Date();
      // Mark all requests in cluster as completed
      const cluster = await Cluster.findById(req.params.id);
      if (cluster) {
        await WasteRequest.updateMany(
          { _id: { $in: cluster.requests } },
          { status: 'completed', completedAt: new Date() }
        );
      }
    } else if (status === 'dispatched') {
      const cluster = await Cluster.findById(req.params.id);
      if (cluster) {
        await WasteRequest.updateMany(
          { _id: { $in: cluster.requests } },
          { status: 'in_progress', assignedTo: driver }
        );
      }
    }

    const cluster = await Cluster.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate({ path: 'requests', populate: { path: 'user', select: 'name email' } });
    res.json({ success: true, cluster });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/ewaste - Add e-waste center
router.post('/ewaste', adminOnly, async (req, res) => {
  try {
    const center = await EWasteCenter.create(req.body);
    res.status(201).json({ success: true, center });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/seed-ewaste - Seed sample e-waste centers for Mumbai/Pune
router.post('/seed-ewaste', adminOnly, async (req, res) => {
  try {
    const count = await EWasteCenter.countDocuments();
    if (count > 0) return res.json({ success: true, message: 'E-waste centers already seeded' });

    const centers = [
      { name: 'GreenTech Recyclers Pune', address: 'Hinjewadi Phase 1, Pune', location: { type: 'Point', coordinates: [73.7379, 18.5912] }, phone: '020-66001234', acceptedTypes: ['all'], timings: { open: '09:00', close: '18:00', days: 'Mon-Sat' }, rating: 4.5, certifications: ['ISO 14001', 'CPCB Authorized'] },
      { name: 'E-Cycle Solutions PCMC', address: 'Pimpri-Chinchwad, Pune', location: { type: 'Point', coordinates: [73.8567, 18.6298] }, phone: '020-27451234', acceptedTypes: ['mobiles', 'laptops', 'computers', 'batteries'], timings: { open: '10:00', close: '17:00', days: 'Mon-Fri' }, rating: 4.2 },
      { name: 'RecycleKaro Kothrud', address: 'Kothrud, Pune', location: { type: 'Point', coordinates: [73.8077, 18.5074] }, phone: '9876543210', acceptedTypes: ['all'], timings: { open: '08:00', close: '20:00', days: 'Mon-Sun' }, rating: 4.7, certifications: ['CPCB Authorized'] },
      { name: 'Mumbai E-Waste Hub Andheri', address: 'Andheri West, Mumbai', location: { type: 'Point', coordinates: [72.8296, 19.1197] }, phone: '022-66771234', acceptedTypes: ['all'], timings: { open: '09:00', close: '18:00', days: 'Mon-Sat' }, rating: 4.3 },
      { name: 'TechRecycle Viman Nagar', address: 'Viman Nagar, Pune', location: { type: 'Point', coordinates: [73.9123, 18.5679] }, phone: '7890123456', acceptedTypes: ['laptops', 'computers', 'tvs', 'printers'], timings: { open: '10:00', close: '19:00', days: 'Mon-Sat' }, rating: 4.0 }
    ];

    await EWasteCenter.insertMany(centers);
    res.json({ success: true, message: `Seeded ${centers.length} e-waste centers` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/users
router.get('/users', adminOnly, async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
