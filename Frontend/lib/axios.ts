import axios, { AxiosInstance, AxiosError } from 'axios';
import { authUtils } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor (no longer needed for token attachment)
axiosInstance.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      await authUtils.logout();
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        const isAuthPage = path.startsWith('/auth/login') || path.startsWith('/auth/signup');
        
        // Only force redirect if we are NOT already on the login/signup page. 
        // This prevents infinite reload loops on the login page's initial session check.
        if (!isAuthPage) {
          window.location.href = '/auth/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
