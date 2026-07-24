const validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Name is required' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'A valid email is required' });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
  }

  const validRoles = ['Attendee', 'Organizer', 'Admin'];
  if (role && !validRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role selection' });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'A valid email is required' });
  }

  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Password is required' });
  }

  next();
};

const validateEvent = (req, res, next) => {
  const { title, description, date, time, location, venue, capacity, category } = req.body;

  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Event title is required' });
  }

  if (!description || typeof description !== 'string' || description.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Event description is required' });
  }

  // Date validation: YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!date || !dateRegex.test(date)) {
    return res.status(400).json({ success: false, message: 'A valid date (YYYY-MM-DD) is required' });
  }

  // Time validation: HH:MM or HH:MM:SS
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
  if (!time || !timeRegex.test(time)) {
    return res.status(400).json({ success: false, message: 'A valid time (HH:MM) is required' });
  }

  if (!location || typeof location !== 'string' || location.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Location is required' });
  }

  if (!venue || typeof venue !== 'string' || venue.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Venue is required' });
  }

  const capacityVal = parseInt(capacity, 10);
  if (isNaN(capacityVal) || capacityVal <= 0) {
    return res.status(400).json({ success: false, message: 'Capacity must be a positive integer' });
  }

  const validCategories = [
    'Technology',
    'Music',
    'Business',
    'Arts & Culture',
    'Sports',
    'Education',
    'Food',
    'Community'
  ];
  if (!category || !validCategories.includes(category)) {
    return res.status(400).json({ success: false, message: 'Invalid category selection' });
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateEvent
};
