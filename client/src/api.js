import axios from 'axios';

const api = axios.create({
  baseURL: 'https://the-breeze-cafe-lounge-hv9evhf4h-pranjal-kauls-projects.vercel.app/api',
  timeout: 15000,
});

export const IMG_BASE = 'https://the-breeze-cafe-lounge-hv9evhf4h-pranjal-kauls-projects.vercel.app/uploads/';

// Request interceptor — attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cafe_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('cafe_token');
      localStorage.removeItem('cafe_user');
      if (!window.location.pathname.includes('/admin/login')) {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const login = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');
export const getUsers = () => api.get('/auth/users');
export const createUser = (data) => api.post('/auth/users', data);
export const deleteUser = (id) => api.delete(`/auth/users/${id}`);

// ── Categories ────────────────────────────────────────────────
export const getCategories = () => api.get('/categories');
export const createCategory = (data) => api.post('/categories', data);
export const updateCategory = (id, data) => api.put(`/categories/${id}`, data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);
export const reorderCategories = (orderedIds) =>
  api.put('/categories/reorder', { orderedIds });

// ── Products ──────────────────────────────────────────────────
export const getProducts = (params) => api.get('/products', { params });
export const getProduct = (id) => api.get(`/products/${id}`);
export const createProduct = (formData) =>
  api.post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateProduct = (id, formData) =>
  api.put(`/products/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteProduct = (id) => api.delete(`/products/${id}`);
export const toggleProductAvailability = (id) => api.put(`/products/${id}/toggle`);
export const reorderProducts = (orderedIds) =>
  api.put('/products/reorder', { orderedIds });

// ── Orders ────────────────────────────────────────────────────
export const createOrder = (data) => api.post('/orders', data);
export const getLiveOrders = () => api.get('/orders/live');
export const getAllOrders = (params) => api.get('/orders', { params });
export const getOrder = (id) => api.get(`/orders/${id}`);
export const updateOrderStatus = (id, status) =>
  api.put(`/orders/${id}/status`, { status });
export const cancelOrder = (id) => api.delete(`/orders/${id}`);
export const getTableOrders = (tableNumber) =>
  api.get(`/orders/table/${tableNumber}`);

// ── Tables ────────────────────────────────────────────────────
export const getTables = () => api.get('/tables');
export const getPublicTables = () => api.get('/tables/public');
export const createTable = (data) => api.post('/tables', data);
export const updateTable = (id, data) => api.put(`/tables/${id}`, data);
export const deleteTable = (id) => api.delete(`/tables/${id}`);
export const getQRDownloadUrl = (id) =>
  `https://the-breeze-cafe-lounge-hv9evhf4h-pranjal-kauls-projects.vercel.app/api/tables/${id}/qr`;

// ── Analytics ─────────────────────────────────────────────────
export const getAnalyticsSummary = () => api.get('/analytics/summary');
export const getAnalyticsSales = (period) =>
  api.get('/analytics/sales', { params: { period } });
export const getPopularItems = () => api.get('/analytics/popular-items');
export const getRevenueByCategory = () => api.get('/analytics/revenue-by-category');
export const getPeakHours = () => api.get('/analytics/peak-hours');

// ── Settings ──────────────────────────────────────────────────
export const getSettings = () => api.get('/settings');
export const updateSettings = (formData) =>
  api.put('/settings', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export default api;
