// Eventora Dashboard Views Control Logic

let currentEditingEventId = null; // Track if we are editing an event or creating new

document.addEventListener('DOMContentLoaded', () => {
  // Profile Update Form
  const profileForm = document.getElementById('profile-update-form');
  if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('profile-name').value.trim();
      const email = document.getElementById('profile-email').value.trim();
      const submitBtn = profileForm.querySelector('button[type="submit"]');

      try {
        submitBtn.disabled = true;
        const response = await API.updateProfile(name, email);
        setStoredUser(response.user);
        
        // Update user greeting in navbar
        const greeting = document.getElementById('user-greeting');
        if (greeting) greeting.textContent = `Hello, ${response.user.name}`;
        
        showToast('Profile successfully updated.', 'success');
      } catch (error) {
        showToast(error.message, 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // Browse buttons on empty lists
  const emptyBrowseBtn = document.getElementById('btn-browse-empty');
  if (emptyBrowseBtn) {
    emptyBrowseBtn.addEventListener('click', () => {
      navigateToView('view-explore');
      const exploreLink = document.getElementById('nav-home');
      if (exploreLink) {
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        exploreLink.classList.add('active');
      }
    });
  }

  // Workspace (Organizer) tab switching
  const workTabs = document.querySelectorAll('.work-tab');
  workTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      workTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      const targetId = tab.getAttribute('data-target');
      document.querySelectorAll('.work-content').forEach(c => c.classList.remove('active'));
      document.getElementById(targetId).classList.add('active');
      
      // If switching back to My Events, cancel edit mode
      if (targetId === 'org-section-my-events') {
        resetEventFormMode();
      }
    });
  });

  // Admin Control Center tab switching
  const adminTabs = document.querySelectorAll('.admin-tab');
  adminTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      adminTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      const targetId = tab.getAttribute('data-target');
      document.querySelectorAll('.admin-content').forEach(c => c.classList.remove('active'));
      document.getElementById(targetId).classList.add('active');
    });
  });

  // Create/Edit Event Form Submission
  const eventForm = document.getElementById('create-event-form');
  if (eventForm) {
    eventForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const eventData = {
        title: document.getElementById('event-title').value.trim(),
        category: document.getElementById('event-category').value,
        date: document.getElementById('event-date').value,
        time: document.getElementById('event-time').value,
        capacity: parseInt(document.getElementById('event-capacity').value, 10),
        location: document.getElementById('event-location').value.trim(),
        venue: document.getElementById('event-venue').value.trim(),
        image_url: document.getElementById('event-image').value.trim() || null,
        description: document.getElementById('event-description').value.trim()
      };

      const submitBtn = eventForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';

      try {
        if (currentEditingEventId) {
          // Update Mode
          const response = await API.updateEvent(currentEditingEventId, eventData);
          showToast(response.message, 'success');
        } else {
          // Create Mode
          const response = await API.createEvent(eventData);
          showToast(response.message, 'success');
        }

        // Reset and redirect
        eventForm.reset();
        resetEventFormMode();
        
        // Load events tab
        document.querySelector('.work-tab[data-target="org-section-my-events"]').click();
        loadOrganizerDashboard();
      } catch (error) {
        showToast(error.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });

    eventForm.addEventListener('reset', () => {
      resetEventFormMode();
    });
  }

  // Participants Modal Close
  const partCloseBtn = document.getElementById('participants-close-btn');
  if (partCloseBtn) {
    partCloseBtn.addEventListener('click', () => {
      document.getElementById('participants-modal').style.display = 'none';
    });
  }
});

/* ==========================================
   1. ATTENDEE DASHBOARD LOGIC
   ========================================== */
async function loadAttendeeDashboard() {
  const user = getStoredUser();
  if (!user) return;

  // Set Profile values
  document.getElementById('profile-name').value = user.name;
  document.getElementById('profile-email').value = user.email;
  document.getElementById('profile-role').value = user.role;

  const listGrid = document.getElementById('attendee-registrations-grid');
  const regCountBadge = document.getElementById('attendee-reg-count');
  if (!listGrid) return;

  listGrid.innerHTML = '<div class="loading-spinner">Loading your tickets...</div>';

  try {
    const response = await API.getMyRegistrations();
    
    regCountBadge.textContent = `${response.count} Ticket${response.count === 1 ? '' : 's'}`;

    if (response.registrations.length === 0) {
      listGrid.innerHTML = `
        <div class="empty-state">
          <p>You haven't registered for any events yet.</p>
          <button class="btn btn-primary btn-sm" onclick="navigateToView('view-explore')">Browse Upcoming Events</button>
        </div>
      `;
      return;
    }

    listGrid.innerHTML = response.registrations.map(reg => {
      const dateObj = new Date(reg.date);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[dateObj.getMonth()];
      const day = dateObj.getDate();
      
      const formattedTime = formatTime(reg.time);

      return `
        <div class="ticket">
          <div class="ticket-date-box">
            <span class="ticket-month">${month}</span>
            <span class="ticket-day">${day}</span>
          </div>
          <div class="ticket-content">
            <div class="ticket-info">
              <h3>${reg.title}</h3>
              <div class="ticket-meta">
                <span>📍 ${reg.location} • ${reg.venue}</span>
                <span>🕒 ${formattedTime}</span>
              </div>
            </div>
            <div>
              <button class="btn btn-outline-danger btn-sm" onclick="cancelBookingFromDashboard(${reg.id})">
                Cancel Ticket
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    listGrid.innerHTML = `<div class="empty-state"><p style="color:var(--primary);">Error: ${error.message}</p></div>`;
  }
}

async function cancelBookingFromDashboard(eventId) {
  showConfirmDialog(
    'Cancel Ticket booking?',
    'Are you sure you want to cancel this booking ticket?',
    async () => {
      try {
        const response = await API.cancelRegistration(eventId);
        showToast(response.message, 'success');
        
        // Remove from memory caches and reload attendee panel
        userRegistrationIds.delete(eventId);
        loadAttendeeDashboard();
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  );
}

/* ==========================================
   2. ORGANIZER DASHBOARD LOGIC
   ========================================== */
async function loadOrganizerDashboard() {
  const tbody = document.getElementById('org-events-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Loading listings...</td></tr>';

  try {
    const response = await API.getMyEvents();
    
    // Calculate statistics
    const total = response.events.length;
    const pending = response.events.filter(e => e.status === 'Pending').length;
    const approved = response.events.filter(e => e.status === 'Approved').length;
    const registrations = response.events.reduce((acc, e) => acc + parseInt(e.registered_count, 10), 0);

    // Set stats text
    document.getElementById('org-stat-total').textContent = total;
    document.getElementById('org-stat-pending').textContent = pending;
    document.getElementById('org-stat-approved').textContent = approved;
    document.getElementById('org-stat-registrations').textContent = registrations;

    if (response.events.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">You haven\'t created any events yet.</td></tr>';
      return;
    }

    tbody.innerHTML = response.events.map(event => {
      const formattedDate = formatDate(event.date);
      const spotsLeft = Math.max(0, event.capacity - event.registered_count);
      
      let approvalBadgeClass = 'status-pending';
      if (event.status === 'Approved') approvalBadgeClass = 'status-approved';
      if (event.status === 'Rejected') approvalBadgeClass = 'status-rejected';
      if (event.status === 'Cancelled') approvalBadgeClass = 'status-cancelled';

      return `
        <tr>
          <td style="font-weight:600;">${event.title}</td>
          <td>${event.category}</td>
          <td>${formattedDate}<br><span style="font-size:12px; color:var(--text-muted);">${formatTime(event.time)}</span></td>
          <td>${event.location}</td>
          <td>
            <strong>${event.registered_count} / ${event.capacity}</strong>
            <br><span style="font-size:12px; color:var(--text-muted);">${spotsLeft} spots left</span>
          </td>
          <td><span class="status-badge ${approvalBadgeClass}">${event.status}</span></td>
          <td>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-outline btn-sm" onclick="editEventFormMode(${event.id})" title="Edit event properties">Edit</button>
              <button class="btn btn-outline btn-sm" onclick="viewParticipants(${event.id})" title="View registered participants">Audits</button>
              <button class="btn btn-outline-danger btn-sm" onclick="deleteEventFromDashboard(${event.id})" title="Delete event listing">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="7" class="table-empty" style="color:var(--primary);">Error: ${error.message}</td></tr>`;
  }
}

// Reset form edit mode indicators
function resetEventFormMode() {
  currentEditingEventId = null;
  const cardTitle = document.querySelector('#org-section-create-event h2');
  const cardDesc = document.querySelector('#org-section-create-event .form-desc');
  const submitBtn = document.querySelector('#create-event-form button[type="submit"]');
  
  if (cardTitle) cardTitle.textContent = 'Create New Event Listing';
  if (cardDesc) cardDesc.textContent = 'Complete the fields below. Once submitted, your event will enter the Admin review pipeline before appearing on the public explorer.';
  if (submitBtn) submitBtn.textContent = 'Submit Event for Review';
}

// Enable edit mode, fetch single details, and populate fields
async function editEventFormMode(eventId) {
  try {
    const response = await API.getEventById(eventId);
    const event = response.event;

    currentEditingEventId = eventId;

    // Switch workspace tab to Create/Edit Form
    document.querySelector('.work-tab[data-target="org-section-create-event"]').click();

    // Adjust card titles
    document.querySelector('#org-section-create-event h2').textContent = 'Edit Event Details';
    document.querySelector('#org-section-create-event .form-desc').innerHTML = `<span style="color:var(--primary); font-weight:600;">Editing Event: ${event.title}</span><br>Warning: Modifying details will reset approval status to <strong>Pending Admin Review</strong>.`;
    document.querySelector('#create-event-form button[type="submit"]').textContent = 'Update Event Details';

    // Populate input fields
    document.getElementById('event-title').value = event.title;
    document.getElementById('event-category').value = event.category;
    document.getElementById('event-date').value = event.date;
    document.getElementById('event-time').value = event.time;
    document.getElementById('event-capacity').value = event.capacity;
    document.getElementById('event-location').value = event.location;
    document.getElementById('event-venue').value = event.venue;
    document.getElementById('event-image').value = event.image_url || '';
    document.getElementById('event-description').value = event.description;
  } catch (error) {
    showToast('Could not load edit details: ' + error.message, 'error');
  }
}

async function deleteEventFromDashboard(eventId) {
  showConfirmDialog(
    'Delete event listing?',
    'Are you sure you want to permanently delete this event? All registrations will be canceled and deleted.',
    async () => {
      try {
        await API.deleteEvent(eventId);
        showToast('Event has been deleted successfully.', 'success');
        loadOrganizerDashboard();
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  );
}

// Fetch participants register and pop details overlay modal
async function viewParticipants(eventId) {
  const modal = document.getElementById('participants-modal');
  const tbody = document.getElementById('participants-tbody');
  
  if (!modal || !tbody) return;

  modal.style.display = 'flex';
  tbody.innerHTML = '<tr><td colspan="3" class="table-empty">Loading registrations register...</td></tr>';

  try {
    const response = await API.getParticipants(eventId);
    
    document.getElementById('participants-event-title').textContent = response.eventTitle;
    document.getElementById('participants-event-capacity').textContent = `Audited bookings count: ${response.count} / ${response.capacity} capacity`;

    if (response.participants.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="table-empty">No attendees have registered for this event yet.</td></tr>';
      return;
    }

    tbody.innerHTML = response.participants.map(p => {
      const regDate = new Date(p.registered_at).toLocaleString();
      return `
        <tr>
          <td style="font-weight:600;">${p.name}</td>
          <td>${p.email}</td>
          <td>${regDate}</td>
        </tr>
      `;
    }).join('');

  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="3" class="table-empty" style="color:var(--primary);">Error: ${error.message}</td></tr>`;
  }
}

/* ==========================================
   3. ADMIN DASHBOARD LOGIC
   ========================================== */
async function loadAdminDashboard() {
  // Load platform stats
  loadAdminStats();
  
  // Load pending approvals list
  loadAdminPendingEvents();

  // Load all users
  loadAdminUsers();

  // Load all events
  loadAdminAllEvents();
}

async function loadAdminStats() {
  try {
    const response = await API.getAdminStats();
    const stats = response.stats;

    document.getElementById('admin-stat-users').textContent = stats.totalUsers;
    document.getElementById('admin-stat-pending').textContent = stats.pendingEvents;
    document.getElementById('admin-stat-approved').textContent = stats.approvedEvents;
    document.getElementById('admin-stat-registrations').textContent = stats.totalRegistrations;
  } catch (error) {
    console.error('Failed to load admin stats:', error);
  }
}

async function loadAdminPendingEvents() {
  const tbody = document.getElementById('admin-pending-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Loading pending reviews...</td></tr>';

  try {
    const response = await API.getPendingEvents();

    if (response.events.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No pending event submissions requiring review.</td></tr>';
      return;
    }

    tbody.innerHTML = response.events.map(event => {
      return `
        <tr>
          <td style="font-weight:600;">${event.title}</td>
          <td>${event.organizer_name}</td>
          <td>${event.category}</td>
          <td>${formatDate(event.date)} at ${formatTime(event.time)}<br><span style="font-size:12px; color:var(--text-muted);">📍 ${event.location}</span></td>
          <td>${event.capacity} seats</td>
          <td>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-secondary btn-sm" onclick="adminApproveReject(${event.id}, 'Approved')">Approve</button>
              <button class="btn btn-outline-danger btn-sm" onclick="adminApproveReject(${event.id}, 'Rejected')">Reject</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-empty" style="color:var(--primary);">Error: ${error.message}</td></tr>`;
  }
}

async function adminApproveReject(eventId, status) {
  try {
    const response = await API.updateEventStatus(eventId, status);
    showToast(response.message, 'success');
    loadAdminDashboard();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function loadAdminUsers() {
  const tbody = document.getElementById('admin-users-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Loading users register...</td></tr>';

  try {
    const response = await API.getAdminUsers();

    if (response.users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="table-empty">No users found.</td></tr>';
      return;
    }

    tbody.innerHTML = response.users.map(user => {
      const regDate = new Date(user.created_at).toLocaleDateString();
      let roleBadge = '<span class="badge" style="background:#E2E3E5; color:#383D41;">Attendee</span>';
      if (user.role === 'Organizer') roleBadge = '<span class="badge" style="background:#CCE5FF; color:#004085;">Organizer</span>';
      if (user.role === 'Admin') roleBadge = '<span class="badge" style="background:#F8D7DA; color:#721C24;">Admin</span>';

      return `
        <tr>
          <td>${user.id}</td>
          <td style="font-weight:600;">${user.name}</td>
          <td>${user.email}</td>
          <td>${roleBadge}</td>
          <td>${regDate}</td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-empty" style="color:var(--primary);">Error: ${error.message}</td></tr>`;
  }
}

async function loadAdminAllEvents() {
  const tbody = document.getElementById('admin-events-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Loading events directory...</td></tr>';

  try {
    // Admin gets all approved/upcoming events by default
    // We can expand filter to fetch all events by omitting date filters (we set date to past-inclusive by sending a filter)
    const response = await API.getEvents({ date: '1970-01-01' }); // Passing empty date to fetch all approved events (even past ones)

    if (response.events.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No events on the platform.</td></tr>';
      return;
    }

    tbody.innerHTML = response.events.map(event => {
      let statusClass = 'status-approved';
      return `
        <tr>
          <td style="font-weight:600;">${event.title}</td>
          <td>${event.category}</td>
          <td>${formatDate(event.date)}</td>
          <td>${event.location}</td>
          <td><span class="status-badge ${statusClass}">${event.status}</span></td>
          <td>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-outline btn-sm" onclick="viewParticipants(${event.id})">Audits</button>
              <button class="btn btn-outline-danger btn-sm" onclick="adminDeleteEvent(${event.id})">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-empty" style="color:var(--primary);">Error: ${error.message}</td></tr>`;
  }
}

async function adminDeleteEvent(eventId) {
  showConfirmDialog(
    'Delete platform event?',
    'Are you sure you want to permanently delete this event as an Admin? Attendees registered will be notified of cancellation.',
    async () => {
      try {
        await API.deleteEvent(eventId);
        showToast('Event has been deleted.', 'success');
        loadAdminDashboard();
        loadExploreEvents();
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  );
}
