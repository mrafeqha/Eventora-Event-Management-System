const express = require('express');
const router = express.Router();
const registrationController = require('../controllers/registrationController');
const { authenticate, authorize } = require('../middleware/auth');

// Attendee-only routes
router.get('/my-registrations', authenticate, authorize('Attendee'), registrationController.getMyRegistrations);
router.post('/:eventId', authenticate, authorize('Attendee'), registrationController.registerForEvent);
router.delete('/:eventId', authenticate, authorize('Attendee'), registrationController.cancelRegistration);

// Organizer/Admin-only routes
router.get('/event/:eventId/participants', authenticate, authorize('Organizer', 'Admin'), registrationController.getEventParticipants);

module.exports = router;
