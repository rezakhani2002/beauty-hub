import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
apiClient.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Next.js App Router context: if we're on a public business page,
  // we might want to pass the tenantSlug via a header or query.
  // But for now, we'll keep it simple.
  
  return config;
});

// Response interceptor to handle 401s (token refresh would go here in the future)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // In a real app, attempt to refresh token first.
      // For MVP, just redirect to login if we are in browser environment.
      if (typeof window !== 'undefined') {
        // Clear tokens
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
