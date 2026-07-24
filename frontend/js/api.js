// Eventora HTTP API Client Wrapper

const API_BASE_URL = '/api';

// Helper to get local stored token
const getStoredToken = () => localStorage.getItem('token');
const setStoredToken = (token) => localStorage.setItem('token', token);
const removeStoredToken = () => localStorage.removeItem('token');

// Helper to get active user details
const getStoredUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};
const setStoredUser = (user) => localStorage.setItem('user', JSON.stringify(user));
const removeStoredUser = () => localStorage.removeItem('user');

// Common request function
async function apiRequest(endpoint, options = {}) {
  const token = getStoredToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      // If unauthorized, clear local session and trigger logout view
      if (response.status === 401) {
        removeStoredToken();
        removeStoredUser();
        window.dispatchEvent(new Event('auth-expired'));
      }
      throw new Error(data.message || 'An error occurred during API request.');
    }

    return data;
  } catch (error) {
    console.error(`API Fetch Error [${endpoint}]:`, error);
    throw error;
  }
}

// API Endpoints Object
const API = {
  // Auth
  register: (name, email, password, role) => 
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role })
    }),
    
  login: (email, password) => 
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
    
  logout: () => 
    apiRequest('/auth/logout', { method: 'POST' }),
    
  getProfile: () => 
    apiRequest('/auth/me', { method: 'GET' }),
    
  updateProfile: (name, email) => 
    apiRequest('/users/profile', {
      method: 'PUT',
      body: JSON.stringify({ name, email })
    }),

  // Events (Public & Protected)
  getEvents: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.category) params.append('category', filters.category);
    if (filters.location) params.append('location', filters.location);
    if (filters.date) params.append('date', filters.date);
    
    return apiRequest(`/events?${params.toString()}`);
  },
  
  getEventById: (id) => 
    apiRequest(`/events/${id}`),
    
  createEvent: (eventData) => 
    apiRequest('/events', {
      method: 'POST',
      body: JSON.stringify(eventData)
    }),
    
  updateEvent: (id, eventData) => 
    apiRequest(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(eventData)
    }),
    
  deleteEvent: (id) => 
    apiRequest(`/events/${id}`, { method: 'DELETE' }),
    
  getMyEvents: () => 
    apiRequest('/events/my-events'),
    
  getPendingEvents: () => 
    apiRequest('/events/pending'),
    
  updateEventStatus: (id, status) => 
    apiRequest(`/events/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  // Registrations (Booking)
  registerForEvent: (eventId) => 
    apiRequest(`/registrations/${eventId}`, { method: 'POST' }),
    
  cancelRegistration: (eventId) => 
    apiRequest(`/registrations/${eventId}`, { method: 'DELETE' }),
    
  getMyRegistrations: () => 
    apiRequest('/registrations/my-registrations'),
    
  getParticipants: (eventId) => 
    apiRequest(`/registrations/event/${eventId}/participants`),

  // Admin Stats
  getAdminStats: () => 
    apiRequest('/users/admin/stats'),
    
  getAdminUsers: () => 
    apiRequest('/users/admin/users')
};
