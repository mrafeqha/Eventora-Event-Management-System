const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { validateEvent } = require('../validators/inputValidators');
const { authenticate, authorize } = require('../middleware/auth');

// Public routes
router.get('/', eventController.getEvents);
router.get('/:id(\\d+)', eventController.getEventById); // Matches numeric ID only to avoid route conflicts

// Protected routes
router.get('/pending', authenticate, authorize('Admin'), eventController.getPendingEvents);
router.get('/my-events', authenticate, authorize('Organizer'), eventController.getMyEvents);
router.post('/', authenticate, authorize('Organizer'), validateEvent, eventController.createEvent);
router.put('/:id', authenticate, authorize('Organizer', 'Admin'), validateEvent, eventController.updateEvent);
router.delete('/:id', authenticate, authorize('Organizer', 'Admin'), eventController.deleteEvent);
router.patch('/:id/status', authenticate, authorize('Admin'), eventController.approveRejectEvent);

module.exports = router;
