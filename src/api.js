import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:9090/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token');

  if (token) {
    cfg.headers.Authorization = `Bearer ${token}`;
  }

  return cfg;
});

export const CV_URL =
  import.meta.env.VITE_CV_URL || 'http://localhost:8000';

export default api;