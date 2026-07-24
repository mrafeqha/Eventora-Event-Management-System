// Eventora Authentication View Handlers

document.addEventListener('DOMContentLoaded', () => {
  const tabLoginBtn = document.getElementById('tab-login');
  const tabRegisterBtn = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const authSubtitle = document.getElementById('auth-subtitle');

  // Switch to Login Tab
  tabLoginBtn.addEventListener('click', () => {
    tabLoginBtn.classList.add('active');
    tabRegisterBtn.classList.remove('active');
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
    authSubtitle.textContent = 'Sign in to book tickets and explore dashboards.';
  });

  // Switch to Register Tab
  tabRegisterBtn.addEventListener('click', () => {
    tabRegisterBtn.classList.add('active');
    tabLoginBtn.classList.remove('active');
    registerForm.classList.add('active');
    loginForm.classList.remove('active');
    authSubtitle.textContent = 'Join Eventora to experience or host amazing events.';
  });

  // Login form submission handler
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Signing in...';
    submitBtn.disabled = true;

    try {
      const response = await API.login(email, password);
      
      // Save session credentials
      setStoredToken(response.token);
      setStoredUser(response.user);

      showToast(`Welcome back, ${response.user.name}!`, 'success');
      
      // Clear inputs
      loginForm.reset();
      
      // Trigger global event to rebuild session UI
      window.dispatchEvent(new Event('auth-changed'));
      
      // Route based on role
      routeToAppropriateDashboard(response.user.role);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  });

  // Register form submission handler
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const role = document.getElementById('register-role').value;

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Creating account...';
    submitBtn.disabled = true;

    try {
      const response = await API.register(name, email, password, role);
      
      // Save session credentials
      setStoredToken(response.token);
      setStoredUser(response.user);

      showToast(`Account successfully created for ${response.user.name}!`, 'success');
      
      // Clear inputs
      registerForm.reset();
      
      // Trigger global session update
      window.dispatchEvent(new Event('auth-changed'));
      
      // Route based on role
      routeToAppropriateDashboard(response.user.role);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  });
});

// Helper: Navigation Router after login
function routeToAppropriateDashboard(role) {
  if (role === 'Admin') {
    navigateToView('view-dashboard-admin');
  } else if (role === 'Organizer') {
    navigateToView('view-dashboard-organizer');
  } else {
    navigateToView('view-dashboard-attendee');
  }
}
