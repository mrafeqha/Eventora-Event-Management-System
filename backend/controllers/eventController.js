const db = require('../config/db');

// @desc    Get all approved upcoming events with filters
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res, next) => {
  try {
    const { search, category, location, date } = req.query;

    let query = `
      SELECT e.*, u.name AS organizer_name,
             (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered_count
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.status = 'Approved'
    `;
    const params = [];

    // Filter by upcoming events by default, unless searching a specific date
    if (date && date !== '1970-01-01') {
      query += ' AND e.date = ?';
      params.push(date);
    } else if (date === '1970-01-01') {
      // Do not filter by date (return all events, past and upcoming)
    } else {
      query += ' AND e.date >= CURDATE()';
    }

    if (category) {
      query += ' AND e.category = ?';
      params.push(category);
    }

    if (location) {
      query += ' AND e.location LIKE ?';
      params.push(`%${location}%`);
    }

    if (search) {
      query += ' AND (e.title LIKE ? OR e.description LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    // Order by upcoming date
    query += ' ORDER BY e.date ASC, e.time ASC';

    const [events] = await db.execute(query, params);

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single event's details
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT e.*, u.name AS organizer_name, u.email AS organizer_email,
             (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered_count
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.id = ?
    `;

    const [events] = await db.execute(query, [id]);

    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const event = events[0];

    res.status(200).json({
      success: true,
      event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new event (Organizer only)
// @route   POST /api/events
// @access  Private (Organizer)
const createEvent = async (req, res, next) => {
  try {
    const { title, description, date, time, location, venue, capacity, category, image_url } = req.body;
    const organizerId = req.user.id;

    const [result] = await db.execute(
      `INSERT INTO events 
        (organizer_id, title, description, date, time, location, venue, capacity, category, image_url, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [
        organizerId,
        title,
        description,
        date,
        time,
        location,
        venue,
        parseInt(capacity, 10),
        category,
        image_url || null
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Event created successfully. Pending Admin approval.',
      eventId: result.insertId
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an event (Organizer own / Admin)
// @route   PUT /api/events/:id
// @access  Private (Organizer/Admin)
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, date, time, location, venue, capacity, category, image_url } = req.body;

    // Fetch existing event
    const [events] = await db.execute('SELECT * FROM events WHERE id = ?', [id]);
    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const event = events[0];

    // Authorization check
    if (req.user.role !== 'Admin' && event.organizer_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this event' });
    }

    // Rule: If edited by organizer, set status back to 'Pending' for admin re-approval
    // If Admin edits, keep their specified status or stay as is
    const updatedStatus = req.user.role === 'Admin' ? (req.body.status || event.status) : 'Pending';

    await db.execute(
      `UPDATE events 
       SET title = ?, description = ?, date = ?, time = ?, location = ?, venue = ?, capacity = ?, category = ?, image_url = ?, status = ?
       WHERE id = ?`,
      [
        title || event.title,
        description || event.description,
        date || event.date,
        time || event.time,
        location || event.location,
        venue || event.venue,
        capacity ? parseInt(capacity, 10) : event.capacity,
        category || event.category,
        image_url !== undefined ? image_url : event.image_url,
        updatedStatus,
        id
      ]
    );

    res.status(200).json({
      success: true,
      message: req.user.role === 'Admin' 
        ? 'Event updated successfully.' 
        : 'Event updated successfully. Resubmitted for Admin approval.',
      status: updatedStatus
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete/Cancel an event (Organizer own / Admin)
// @route   DELETE /api/events/:id
// @access  Private (Organizer/Admin)
const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Fetch existing event
    const [events] = await db.execute('SELECT * FROM events WHERE id = ?', [id]);
    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const event = events[0];

    // Authorization check
    if (req.user.role !== 'Admin' && event.organizer_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this event' });
    }

    // Perform deletion (registrations cascade deleted in SQL schema)
    await db.execute('DELETE FROM events WHERE id = ?', [id]);

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get organizer's own events
// @route   GET /api/events/my-events
// @access  Private (Organizer)
const getMyEvents = async (req, res, next) => {
  try {
    const organizerId = req.user.id;

    const query = `
      SELECT e.*,
             (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered_count
      FROM events e
      WHERE e.organizer_id = ?
      ORDER BY e.date ASC, e.time ASC
    `;

    const [events] = await db.execute(query, [organizerId]);

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all pending events (Admin only)
// @route   GET /api/events/pending
// @access  Private (Admin)
const getPendingEvents = async (req, res, next) => {
  try {
    const query = `
      SELECT e.*, u.name AS organizer_name
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.status = 'Pending'
      ORDER BY e.created_at DESC
    `;

    const [events] = await db.execute(query);

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or Reject an event (Admin only)
// @route   PATCH /api/events/:id/status
// @access  Private (Admin)
const approveRejectEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'Approved' or 'Rejected'

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Approved or Rejected' });
    }

    const [events] = await db.execute('SELECT * FROM events WHERE id = ?', [id]);
    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    await db.execute('UPDATE events SET status = ? WHERE id = ?', [status, id]);

    res.status(200).json({
      success: true,
      message: `Event has been successfully ${status.toLowerCase()}`,
      status
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getMyEvents,
  getPendingEvents,
  approveRejectEvent
};
