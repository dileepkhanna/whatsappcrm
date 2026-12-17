import axios from 'axios';

// Dynamically determine the base URL
// For development (npm run dev): Use empty string so Vite proxy handles /api requests
// For production build: Use VITE_API_URL or current domain
const getBaseURL = () => {
  // In development mode, use empty baseURL so Vite's proxy works
  // The proxy will forward /api/* requests to http://localhost:3010
  if (import.meta.env.DEV) {
    return ''; // This makes axios use relative paths, allowing Vite proxy to work
  }
  
  // In production, check if VITE_API_URL is set
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Use window.location to get the current domain
  // This way it automatically works with any production domain
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol; // http: or https:
    const host = window.location.host; // domain:port
    return `${protocol}//${host}`;
  }
  
  // Fallback
  return '';
};

// Create axios instance with default config
export const client = axios.create({
  baseURL: getBaseURL(),
  timeout: 60000,  // 60s default — AI generation needs up to 2 min so we override per-call
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('wacrm_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors
client.interceptors.response.use(
  (response) => {
    // Return the full response object, not just response.data
    // This way components can access response.data.success, response.data.token, etc.
    return response;
  },
  (error) => {
    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      localStorage.removeItem('wacrm_token');
      localStorage.removeItem('wacrm_role');
      window.location.href = '/login';
    }
    
    // Return error with more context
    return Promise.reject(error);
  }
);
