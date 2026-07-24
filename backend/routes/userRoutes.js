const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

// Profile routes
router.put('/profile', authenticate, userController.updateProfile);

// Admin-only control center routes
router.get('/admin/stats', authenticate, authorize('Admin'), userController.getAdminStats);
router.get('/admin/users', authenticate, authorize('Admin'), userController.getAllUsers);

module.exports = router;
