import axios from 'axios';

const BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000';
const api = axios.create({
  baseURL: `${BASE}/api`,
  headers: { 'Content-Type': 'application/json' }
});
export default api;
