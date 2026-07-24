const db = require('../config/db');

// @desc    Get dashboard statistics (Admin only)
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getAdminStats = async (req, res, next) => {
  try {
    const [
      [usersRes],
      [pendingRes],
      [approvedRes],
      [totalEventsRes],
      [registrationsRes]
    ] = await Promise.all([
      db.execute('SELECT COUNT(*) AS count FROM users'),
      db.execute("SELECT COUNT(*) AS count FROM events WHERE status = 'Pending'"),
      db.execute("SELECT COUNT(*) AS count FROM events WHERE status = 'Approved'"),
      db.execute('SELECT COUNT(*) AS count FROM events'),
      db.execute('SELECT COUNT(*) AS count FROM registrations')
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers: usersRes[0].count,
        pendingEvents: pendingRes[0].count,
        approvedEvents: approvedRes[0].count,
        totalEvents: totalEventsRes[0].count,
        totalRegistrations: registrationsRes[0].count
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (Admin only)
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res, next) => {
  try {
    const [users] = await db.execute(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private (Authenticated)
const updateProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const userId = req.user.id;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'A valid email is required' });
    }

    // Check if email is already taken by another user
    const [existing] = await db.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Email is already taken by another user' });
    }

    // Update in database
    await db.execute('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, userId]);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: userId,
        name,
        email,
        role: req.user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  updateProfile
};
