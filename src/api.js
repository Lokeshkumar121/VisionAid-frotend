import axios from 'axios';
const api = axios.create({ baseURL: 'http://localhost:9090/api' });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export const CV_URL = 'http://localhost:8000';
export default api;