// Eventora Frontend Main Application bootstrap & routing

let confirmYesAction = null; // Holds callback for confirmation modal

document.addEventListener('DOMContentLoaded', async () => {
  // Navigation Event Listeners
  document.getElementById('nav-logo-btn').addEventListener('click', (e) => {
    e.preventDefault();
    triggerNavigation('view-explore', 'nav-home');
  });

  document.getElementById('nav-home').addEventListener('click', (e) => {
    e.preventDefault();
    triggerNavigation('view-explore', 'nav-home');
  });

  document.getElementById('nav-host').addEventListener('click', (e) => {
    e.preventDefault();
    triggerNavigation('view-dashboard-organizer', 'nav-host');
    // Force open 'Create Event' tab directly
    const createTab = document.querySelector('.work-tab[data-target="org-section-create-event"]');
    if (createTab) createTab.click();
  });

  document.getElementById('nav-dashboard').addEventListener('click', (e) => {
    e.preventDefault();
    const user = getStoredUser();
    if (user) {
      if (user.role === 'Organizer') {
        triggerNavigation('view-dashboard-organizer', 'nav-dashboard');
      } else {
        triggerNavigation('view-dashboard-attendee', 'nav-dashboard');
      }
    }
  });

  document.getElementById('nav-admin').addEventListener('click', (e) => {
    e.preventDefault();
    triggerNavigation('view-dashboard-admin', 'nav-admin');
  });

  document.getElementById('nav-login-btn').addEventListener('click', (e) => {
    e.preventDefault();
    triggerNavigation('view-auth');
    // Ensure login tab is highlighted
    const loginTab = document.getElementById('tab-login');
    if (loginTab) loginTab.click();
  });

  document.getElementById('nav-register-btn').addEventListener('click', (e) => {
    e.preventDefault();
    triggerNavigation('view-auth');
    // Ensure register tab is highlighted
    const regTab = document.getElementById('tab-register');
    if (regTab) regTab.click();
  });

  document.getElementById('promo-host-btn').addEventListener('click', (e) => {
    e.preventDefault();
    const user = getStoredUser();
    if (user && user.role === 'Organizer') {
      triggerNavigation('view-dashboard-organizer', 'nav-dashboard');
    } else {
      triggerNavigation('view-auth');
      const regTab = document.getElementById('tab-register');
      if (regTab) {
        regTab.click();
        document.getElementById('register-role').value = 'Organizer';
      }
    }
  });

  // Sign out listener
  document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
      await API.logout();
      removeStoredToken();
      removeStoredUser();
      
      showToast('Successfully signed out.', 'success');
      
      // Trigger session update
      window.dispatchEvent(new Event('auth-expired'));
      
      // Redirect to home
      triggerNavigation('view-explore', 'nav-home');
    } catch (error) {
      showToast('Logout error: ' + error.message, 'error');
    }
  });

  // Confirm dialog actions
  document.getElementById('confirm-cancel-btn').addEventListener('click', () => {
    document.getElementById('confirm-modal').style.display = 'none';
    confirmYesAction = null;
  });

  document.getElementById('confirm-yes-btn').addEventListener('click', () => {
    document.getElementById('confirm-modal').style.display = 'none';
    if (typeof confirmYesAction === 'function') {
      confirmYesAction();
    }
    confirmYesAction = null;
  });

  // Listen for session/authentication triggers
  window.addEventListener('auth-changed', () => {
    updateNavbarUI();
  });

  window.addEventListener('auth-expired', () => {
    updateNavbarUI();
  });

  // Boot checking: Try fetching current profile session from backend
  await verifySession();
});

// Verifies if token in localStorage is valid on page refresh
async function verifySession() {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const response = await API.getProfile();
      setStoredUser(response.user);
      window.dispatchEvent(new Event('auth-changed'));
    } catch (error) {
      console.warn('Session verification failed, logging out locally:', error.message);
      removeStoredToken();
      removeStoredUser();
      window.dispatchEvent(new Event('auth-expired'));
    }
  } else {
    updateNavbarUI();
  }
}

// Router switcher wrapper
function triggerNavigation(viewId, activeNavLinkId = null) {
  // Highlight active link in navbar
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });

  if (activeNavLinkId) {
    const activeLink = document.getElementById(activeNavLinkId);
    if (activeLink) activeLink.classList.add('active');
  }

  navigateToView(viewId);
}

// Low level view toggler
function navigateToView(viewId) {
  document.querySelectorAll('.app-view').forEach(view => {
    view.classList.remove('active');
  });

  const targetView = document.getElementById(viewId);
  if (targetView) {
    targetView.classList.add('active');
    
    // Auto load dashboard components if routing to them
    if (viewId === 'view-dashboard-attendee') {
      loadAttendeeDashboard();
    } else if (viewId === 'view-dashboard-organizer') {
      loadOrganizerDashboard();
    } else if (viewId === 'view-dashboard-admin') {
      loadAdminDashboard();
    } else if (viewId === 'view-explore') {
      loadExploreEvents();
    }
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Rebuild navbar based on credentials
function updateNavbarUI() {
  const token = localStorage.getItem('token');
  const user = getStoredUser();

  const authSection = document.getElementById('nav-auth-section');
  const userSection = document.getElementById('nav-user-section');
  const userGreeting = document.getElementById('user-greeting');
  
  const navHost = document.getElementById('nav-host');
  const navDashboard = document.getElementById('nav-dashboard');
  const navAdmin = document.getElementById('nav-admin');

  if (token && user) {
    // Authenticated
    authSection.style.display = 'none';
    userSection.style.display = 'flex';
    userGreeting.textContent = `Hello, ${user.name}`;

    // Role specific buttons
    if (user.role === 'Admin') {
      navHost.style.display = 'none';
      navDashboard.style.display = 'none';
      navAdmin.style.display = 'inline-block';
    } else if (user.role === 'Organizer') {
      navHost.style.display = 'inline-block';
      navDashboard.style.display = 'inline-block';
      navAdmin.style.display = 'none';
    } else {
      // Attendee
      navHost.style.display = 'none';
      navDashboard.style.display = 'inline-block';
      navAdmin.style.display = 'none';
    }
  } else {
    // Guest
    authSection.style.display = 'flex';
    userSection.style.display = 'none';
    
    navHost.style.display = 'none';
    navDashboard.style.display = 'none';
    navAdmin.style.display = 'none';
  }
}

// Toast notification generator
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
  
  toast.innerHTML = `
    <span>${message}</span>
    <button class="toast-close">&times;</button>
  `;

  container.appendChild(toast);

  // Close button trigger
  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.remove();
  });

  // Auto remove toast after 5s
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 5000);
}

// Confirmation Dialog Pop-up
function showConfirmDialog(title, message, onYesCallback) {
  const modal = document.getElementById('confirm-modal');
  if (!modal) return;

  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  
  modal.style.display = 'flex';
  confirmYesAction = onYesCallback;
}
