import axios from "axios";
import { authStore } from "../store/authStore";
import { expiredLoginUrl } from "../utils/loginReturn";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
});

// Request interceptor: attach Bearer token
axiosInstance.interceptors.request.use((config) => {
  const { token } = authStore.getState();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: on 401 (expired token) sign out and go to the login page with a message; after signing in
// again the user returns to the page they were on (Phase 10).
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const providerUnauthorized = error.config?.url === "/api/v1/email-log/test"
      && error.response?.data?.provider_status === 401;
    if (error.response?.status === 401 && error.config?.url !== "/api/v1/auth/login" && !providerUnauthorized) {
      authStore.logout();
      if (window.location.pathname !== "/login") window.location.href = expiredLoginUrl(window.location);
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
