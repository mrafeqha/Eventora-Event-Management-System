const db = require('../config/db');

// @desc    Register for an event
// @route   POST /api/registrations/:eventId
// @access  Private (Attendee)
const registerForEvent = async (req, res, next) => {
  let connection;
  try {
    connection = await db.getConnection();
    const { eventId } = req.params;
    const userId = req.user.id;

    // Start database transaction
    await connection.beginTransaction();

    // 1. Lock the event row to prevent concurrent updates on registrations for this event
    const [events] = await connection.execute(
      'SELECT id, title, capacity, status, date FROM events WHERE id = ? FOR UPDATE',
      [eventId]
    );

    if (events.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const event = events[0];

    // 2. Validate event is approved
    if (event.status !== 'Approved') {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Registration is not open for this event' });
    }

    // 3. Validate event is upcoming
    const today = new Date().toISOString().split('T')[0];
    if (event.date < today) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Cannot register for past events' });
    }

    // 4. Check if user is already registered (unique constraint will catch it too, but we check here for a clean error)
    const [duplicates] = await connection.execute(
      'SELECT id FROM registrations WHERE user_id = ? AND event_id = ?',
      [userId, eventId]
    );
    if (duplicates.length > 0) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'You are already registered for this event' });
    }

    // 5. Check capacity
    const [regCounts] = await connection.execute(
      'SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?',
      [eventId]
    );
    const currentRegistered = regCounts[0].count;

    if (currentRegistered >= event.capacity) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Event is full' });
    }

    // 6. Create registration record
    await connection.execute(
      'INSERT INTO registrations (user_id, event_id) VALUES (?, ?)',
      [userId, eventId]
    );

    // Commit transaction
    await connection.commit();

    res.status(201).json({
      success: true,
      message: `Successfully registered for "${event.title}"!`,
      spotsLeft: event.capacity - (currentRegistered + 1)
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// @desc    Cancel registration
// @route   DELETE /api/registrations/:eventId
// @access  Private (Attendee)
const cancelRegistration = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    const [result] = await db.execute(
      'DELETE FROM registrations WHERE user_id = ? AND event_id = ?',
      [userId, eventId]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({ success: false, message: 'You are not registered for this event' });
    }

    res.status(200).json({
      success: true,
      message: 'Registration successfully cancelled'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's registered events
// @route   GET /api/registrations/my-registrations
// @access  Private (Attendee)
const getMyRegistrations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT r.id AS registration_id, r.registered_at, 
             e.id AS id, e.title, e.description, e.date, e.time, e.location, e.venue, e.capacity, e.category, e.image_url, e.status,
             u.name AS organizer_name
      FROM registrations r
      JOIN events e ON r.event_id = e.id
      JOIN users u ON e.organizer_id = u.id
      WHERE r.user_id = ?
      ORDER BY e.date ASC, e.time ASC
    `;

    const [registrations] = await db.execute(query, [userId]);

    res.status(200).json({
      success: true,
      count: registrations.length,
      registrations
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get participants for an event (Organizer of event / Admin)
// @route   GET /api/events/:eventId/participants
// @access  Private (Organizer/Admin)
const getEventParticipants = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    // Verify event exists
    const [events] = await db.execute('SELECT * FROM events WHERE id = ?', [eventId]);
    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const event = events[0];

    // Authorization: Admin or Owner Organizer
    if (req.user.role !== 'Admin' && event.organizer_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view participants for this event' });
    }

    const query = `
      SELECT u.id, u.name, u.email, r.registered_at
      FROM registrations r
      JOIN users u ON r.user_id = u.id
      WHERE r.event_id = ?
      ORDER BY r.registered_at ASC
    `;

    const [participants] = await db.execute(query, [eventId]);

    res.status(200).json({
      success: true,
      eventTitle: event.title,
      capacity: event.capacity,
      count: participants.length,
      participants
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getEventParticipants
};
