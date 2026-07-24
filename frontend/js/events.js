// Eventora Event Explorer & Details Modal Logic

// Category-specific fallback images
const CATEGORY_IMAGES = {
  'Technology': 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
  'Music': 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80',
  'Business': 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80',
  'Arts & Culture': 'https://images.unsplash.com/photo-1531058020387-3be344559767?auto=format&fit=crop&w=800&q=80',
  'Sports': 'https://images.unsplash.com/photo-1502224562085-639556652f33?auto=format&fit=crop&w=800&q=80',
  'Education': 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80',
  'Food': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
  'Community': 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80'
};
const DEFAULT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80';

// Store active filters state
let activeFilters = {
  search: '',
  category: '',
  location: '',
  date: ''
};

// Store current attendee's active registrations to check register button state
let userRegistrationIds = new Set();

document.addEventListener('DOMContentLoaded', () => {
  const searchForm = document.getElementById('search-filter-form');
  const categoryChips = document.getElementById('category-chips-list');
  const eventsContainer = document.getElementById('events-grid-container');
  const resultsCount = document.getElementById('results-count-badge');
  
  // Modal Elements
  const detailsModal = document.getElementById('event-details-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  
  // Initial load
  loadExploreEvents();

  // Listen for user auth changes to rebuild event registration actions
  window.addEventListener('auth-changed', async () => {
    await fetchUserRegistrations();
    loadExploreEvents();
  });

  window.addEventListener('auth-expired', () => {
    userRegistrationIds.clear();
    loadExploreEvents();
  });

  // Search form submit
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      activeFilters.search = document.getElementById('search-keyword').value.trim();
      activeFilters.category = document.getElementById('search-category').value;
      activeFilters.location = document.getElementById('search-location').value.trim();
      activeFilters.date = document.getElementById('search-date').value;
      
      // Update active chip highlight
      updateActiveCategoryChip(activeFilters.category);
      
      loadExploreEvents();
    });
  }

  // Category chip click filters
  if (categoryChips) {
    categoryChips.addEventListener('click', (e) => {
      if (e.target.classList.contains('chip')) {
        const category = e.target.getAttribute('data-category');
        activeFilters.category = category;
        
        // Update select dropdown value in search form
        document.getElementById('search-category').value = category;
        
        // Update chip highlights
        updateActiveCategoryChip(category);
        
        loadExploreEvents();
      }
    });
  }

  // Close details modal
  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', () => {
      detailsModal.style.display = 'none';
      document.body.style.overflow = 'auto'; // Re-enable body scroll
    });
  }
  
  // Close modal when clicking overlay background
  window.addEventListener('click', (e) => {
    if (e.target === detailsModal) {
      detailsModal.style.display = 'none';
      document.body.style.overflow = 'auto';
    }
  });
});

// Fetch registrations for the logged-in attendee
async function fetchUserRegistrations() {
  const user = getStoredUser();
  if (user && user.role === 'Attendee') {
    try {
      const response = await API.getMyRegistrations();
      userRegistrationIds = new Set(response.registrations.map(r => r.id));
    } catch (error) {
      console.error('Failed to pre-fetch registrations:', error);
    }
  } else {
    userRegistrationIds.clear();
  }
}

// Update active chip class
function updateActiveCategoryChip(category) {
  const chips = document.querySelectorAll('#category-chips-list .chip');
  chips.forEach(chip => {
    if (chip.getAttribute('data-category') === category) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });
}

// Load events from backend and render grids
async function loadExploreEvents() {
  const container = document.getElementById('events-grid-container');
  const countBadge = document.getElementById('results-count-badge');
  
  if (!container) return;
  container.innerHTML = '<div class="loading-spinner">Loading experiences...</div>';
  
  try {
    // If attendee is logged in, ensure we know their registrations first
    if (getStoredToken() && userRegistrationIds.size === 0) {
      await fetchUserRegistrations();
    }
    
    const response = await API.getEvents(activeFilters);
    
    countBadge.textContent = `${response.count} Eventora event${response.count === 1 ? '' : 's'} found`;
    
    if (response.events.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p>No upcoming events match your active filters.</p>
          <button class="btn btn-outline btn-sm" onclick="resetFilters()">Reset All Filters</button>
        </div>
      `;
      return;
    }

    container.innerHTML = response.events.map(event => renderEventCard(event)).join('');
  } catch (error) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p style="color: var(--primary); font-weight: 600;">Failed to connect to backend service.</p>
        <p style="font-size: 13px; margin-top: 4px;">${error.message}</p>
        <button class="btn btn-primary btn-sm" style="margin-top: 15px;" onclick="loadExploreEvents()">Try Reconnecting</button>
      </div>
    `;
    countBadge.textContent = 'Connection Error';
  }
}

// Global filter reset helper
function resetFilters() {
  activeFilters = { search: '', category: '', location: '', date: '' };
  
  const form = document.getElementById('search-filter-form');
  if (form) form.reset();
  
  updateActiveCategoryChip('');
  loadExploreEvents();
}

// Format date to local readable format
function formatDate(dateStr) {
  const dateObj = new Date(dateStr);
  const options = { month: 'short', day: 'numeric', year: 'numeric' };
  return dateObj.toLocaleDateString('en-US', options);
}

// Format time string to 12-hour format
function formatTime(timeStr) {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10);
  const minutes = parts[1];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes} ${ampm}`;
}

// Build Event Card HTML
function renderEventCard(event) {
  const dateObj = new Date(event.date);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[dateObj.getMonth()];
  const day = dateObj.getDate();
  
  const formattedTime = formatTime(event.time);
  
  // Capacity calculation
  const spotsLeft = Math.max(0, event.capacity - event.registered_count);
  let capacityText = `${event.registered_count} / ${event.capacity} registered`;
  let isFull = spotsLeft === 0;
  
  if (isFull) {
    capacityText = `<span class="capacity-alert">Event Full</span>`;
  } else if (spotsLeft <= 5) {
    capacityText = `<span class="capacity-alert">${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} left</span>`;
  } else {
    capacityText = `<span>${spotsLeft} spots left</span>`;
  }

  // Create Category lower-case class name
  const catClass = `cat-${event.category.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-')}`;
  
  // Get image URL, falling back to category image or generic fallback
  const eventImageUrl = event.image_url || CATEGORY_IMAGES[event.category] || DEFAULT_FALLBACK_IMAGE;
  const imageDiv = `<img src="${eventImageUrl}" class="card-img" alt="${event.title}" onerror="this.onerror=null; this.src='${DEFAULT_FALLBACK_IMAGE}';">`;

  return `
    <div class="event-card">
      <div class="card-img-placeholder">
        ${imageDiv}
        <div class="date-badge">
          <span class="date-badge-month">${month}</span>
          <span class="date-badge-day">${day}</span>
        </div>
      </div>
      <div class="card-body">
        <div>
          <span class="category-chip ${catClass}">${event.category}</span>
        </div>
        <h3 class="card-title">${event.title}</h3>
        <div class="card-meta">
          <div class="meta-row">
            <span>📍 ${event.location} • ${event.venue}</span>
          </div>
          <div class="meta-row">
            <span>🕒 ${formattedTime}</span>
          </div>
          <div class="meta-row">
            <span>👤 Host: ${event.organizer_name}</span>
          </div>
        </div>
        <div class="card-footer">
          <span class="capacity-meter-sm">${capacityText}</span>
          <button class="btn btn-outline btn-sm" onclick="openEventDetails(${event.id})">Details</button>
        </div>
      </div>
    </div>
  `;
}

// Open and populate Details Modal
async function openEventDetails(eventId) {
  const modal = document.getElementById('event-details-modal');
  if (!modal) return;

  try {
    // Show spinner in modal body first
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Prevent main page scrolling
    
    // Fetch live details
    const response = await API.getEventById(eventId);
    const event = response.event;
    
    // Set banner color / image with category and global fallbacks
    const banner = document.getElementById('modal-image-banner');
    const modalImageUrl = event.image_url || CATEGORY_IMAGES[event.category] || DEFAULT_FALLBACK_IMAGE;
    banner.style.backgroundImage = `url('${modalImageUrl}')`;
    banner.style.backgroundSize = 'cover';
    banner.style.backgroundPosition = 'center';

    // Populate modal text
    const catClass = `cat-${event.category.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-')}`;
    const categoryLabel = document.getElementById('modal-category');
    categoryLabel.className = `modal-category-chip ${catClass}`;
    categoryLabel.textContent = event.category;

    document.getElementById('modal-title').textContent = event.title;
    document.getElementById('modal-date-time').textContent = `${formatDate(event.date)} at ${formatTime(event.time)}`;
    document.getElementById('modal-location-venue').textContent = `${event.location} • ${event.venue}`;
    document.getElementById('modal-organizer').innerHTML = `${event.organizer_name}<br><span style="font-size:12px; color:var(--text-muted);">${event.organizer_email}</span>`;
    document.getElementById('modal-description').textContent = event.description;

    // Capacity progress details
    const spotsLeft = Math.max(0, event.capacity - event.registered_count);
    const progressPercent = Math.min(100, (event.registered_count / event.capacity) * 100);
    
    document.getElementById('modal-spots-count').textContent = `${event.registered_count} / ${event.capacity} registered`;
    
    const spotsLeftLabel = document.getElementById('modal-spots-left');
    if (spotsLeft === 0) {
      spotsLeftLabel.textContent = 'Event Full';
      spotsLeftLabel.className = 'spots-left-label capacity-alert';
    } else {
      spotsLeftLabel.textContent = `${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} left`;
      spotsLeftLabel.className = 'spots-left-label';
    }

    document.getElementById('modal-progress-fill').style.width = `${progressPercent}%`;

    // Action button render based on authentication state
    renderModalActionButton(event);
  } catch (error) {
    showToast('Failed to load event details: ' + error.message, 'error');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
  }
}

// Injects the appropriate action button into the modal
function renderModalActionButton(event) {
  const wrapper = document.getElementById('modal-action-wrapper');
  if (!wrapper) return;

  const user = getStoredUser();
  const token = getStoredToken();
  const spotsLeft = Math.max(0, event.capacity - event.registered_count);

  if (!token) {
    // Guest
    wrapper.innerHTML = `
      <button class="btn btn-primary" onclick="redirectToLoginForBooking()">
        Sign In to Register
      </button>
    `;
    return;
  }

  // Signed in
  if (user.role === 'Attendee') {
    const isRegistered = userRegistrationIds.has(event.id);
    
    if (isRegistered) {
      wrapper.innerHTML = `
        <button class="btn btn-outline-danger" onclick="cancelRegistrationFromModal(${event.id})">
          Cancel Ticket
        </button>
      `;
    } else if (spotsLeft === 0) {
      wrapper.innerHTML = `
        <button class="btn btn-outline" disabled style="cursor: not-allowed;">
          Fully Booked
        </button>
      `;
    } else {
      wrapper.innerHTML = `
        <button class="btn btn-primary" onclick="registerFromModal(${event.id})">
          Confirm Spot
        </button>
      `;
    }
  } else if (user.role === 'Organizer') {
    if (event.organizer_id === user.id) {
      wrapper.innerHTML = `
        <div style="text-align: right;">
          <span style="font-size:12px; font-weight:600; color:var(--text-muted); display:block; margin-bottom:5px;">This is your event listing</span>
          <button class="btn btn-secondary btn-sm" onclick="editEventFromModal(${event.id})">Edit Listing</button>
        </div>
      `;
    } else {
      wrapper.innerHTML = `<span style="font-size:13px; font-weight:600; color:var(--text-muted);">Viewing as Organizer</span>`;
    }
  } else if (user.role === 'Admin') {
    let adminActions = '';
    if (event.status === 'Pending') {
      adminActions = `
        <button class="btn btn-primary btn-sm" onclick="approveRejectFromModal(${event.id}, 'Approved')" style="margin-right:8px;">Approve</button>
        <button class="btn btn-outline-danger btn-sm" onclick="approveRejectFromModal(${event.id}, 'Rejected')">Reject</button>
      `;
    } else {
      adminActions = `<span style="font-size:13px; font-weight:600; color:var(--text-muted); margin-right: 15px;">Status: ${event.status}</span>`;
    }
    wrapper.innerHTML = `
      <div style="display:flex; align-items:center;">
        ${adminActions}
        <button class="btn btn-outline btn-sm" onclick="deleteEventFromModal(${event.id})" style="margin-left:8px;">Delete</button>
      </div>
    `;
  }
}

// Action helpers
function redirectToLoginForBooking() {
  document.getElementById('event-details-modal').style.display = 'none';
  document.body.style.overflow = 'auto';
  navigateToView('view-auth');
  showToast('Please sign in to confirm your booking.', 'info');
}

async function registerFromModal(eventId) {
  const btn = document.querySelector('#modal-action-wrapper button');
  btn.disabled = true;
  btn.textContent = 'Processing...';

  try {
    const response = await API.registerForEvent(eventId);
    showToast(response.message, 'success');
    
    // Add to registrations list
    userRegistrationIds.add(eventId);
    
    // Reload modal details & exploration lists
    await openEventDetails(eventId);
    loadExploreEvents();
  } catch (error) {
    showToast(error.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Confirm Spot';
  }
}

async function cancelRegistrationFromModal(eventId) {
  showConfirmDialog(
    'Cancel Registration?',
    'Are you sure you want to cancel your registration ticket? This will free up the seat for other attendees.',
    async () => {
      try {
        const response = await API.cancelRegistration(eventId);
        showToast(response.message, 'success');
        
        userRegistrationIds.delete(eventId);
        
        await openEventDetails(eventId);
        loadExploreEvents();
        
        // If attendee dashboard is currently rendered, refresh it
        if (document.getElementById('view-dashboard-attendee').classList.contains('active')) {
          loadAttendeeDashboard();
        }
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  );
}

function editEventFromModal(eventId) {
  document.getElementById('event-details-modal').style.display = 'none';
  document.body.style.overflow = 'auto';
  navigateToView('view-dashboard-organizer');
  // Switch to edit mode on dashboard
  editEventFormMode(eventId);
}

async function deleteEventFromModal(eventId) {
  showConfirmDialog(
    'Delete Event Listing?',
    'Are you sure you want to permanently delete this event? This will cancel all attendee registrations.',
    async () => {
      try {
        await API.deleteEvent(eventId);
        showToast('Event listing has been deleted.', 'success');
        document.getElementById('event-details-modal').style.display = 'none';
        document.body.style.overflow = 'auto';
        
        loadExploreEvents();
        
        // Refresh admin dashboard if active
        if (document.getElementById('view-dashboard-admin').classList.contains('active')) {
          loadAdminDashboard();
        }
      } catch (error) {
        showToast(error.message, 'error');
      }
    }
  );
}

async function approveRejectFromModal(eventId, status) {
  try {
    const response = await API.updateEventStatus(eventId, status);
    showToast(response.message, 'success');
    
    await openEventDetails(eventId);
    loadExploreEvents();
    
    // Refresh admin list if active
    if (document.getElementById('view-dashboard-admin').classList.contains('active')) {
      loadAdminDashboard();
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
}
