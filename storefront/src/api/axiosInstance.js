import axios from 'axios';
import { isExpiredSession } from './sessionExpiry';
import { expiredLoginUrl } from '../utils/loginReturn';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
});

// Attach customer token from sessionStorage (Article: never use localStorage for JWTs)
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('customer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 → redirect to login (expired session). A 401 from a password-confirmation call (passwordCheck)
// is a wrong password: the form shows its own message and the customer stays signed in (sessionExpiry.js).
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (isExpiredSession(error)) {
      sessionStorage.removeItem('customer_token');
      sessionStorage.removeItem('customer');
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/signup') {
        window.location.href = expiredLoginUrl(window.location);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
