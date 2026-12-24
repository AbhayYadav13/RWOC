import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000',
});

console.log('API BaseURL:', api.defaults.baseURL);

// Add a request interceptor to include the admin password in headers
api.interceptors.request.use(
  config => {
    const adminPassword = localStorage.getItem('adminPassword');
    if (adminPassword) {
      config.headers['x-admin-password'] = adminPassword;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

export default api;
