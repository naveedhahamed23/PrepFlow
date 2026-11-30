import axios from "axios";

/**
 * Central Axios instance.
 *
 * Authentication requests use the same-origin /api proxy by default.
 * Set VITE_API_BASE_URL only when the API is hosted on another origin.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the JWT issued by the Spring Boot authentication endpoints.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("prepflow_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Clear invalid sessions when protected API requests return 401.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("prepflow_token");
      localStorage.removeItem("prepflow_user");
      window.dispatchEvent(new Event("prepflow:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default api;

/**
 * Small helper used by every mock service function so each one has the
 * exact same shape a real Axios response would have: { data, status }.
 * This means pages can call `const { data } = await xService.getY()`
 * whether the backend is mocked or real.
 */
export function mockResponse(data, delay = 500, status = 200) {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ data, status }), delay);
  });
}
