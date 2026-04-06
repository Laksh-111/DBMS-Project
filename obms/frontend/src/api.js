// src/api.js  — Centralised API calls via axios

import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach JWT token to every request
API.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Auth
export const register  = d => API.post('/auth/register', d);
export const login     = d => API.post('/auth/login', d);
export const getMe     = () => API.get('/auth/me');

// Books
export const getBooks      = (params = {}) => API.get('/books', { params });
export const getBook       = id            => API.get(`/books/${id}`);
export const addBook       = d             => API.post('/books', d);
export const updateBook    = (id, d)       => API.put(`/books/${id}`, d);
export const deleteBook    = id            => API.delete(`/books/${id}`);
export const getCategories = ()            => API.get('/books/categories');

// Orders
export const placeOrder = d  => API.post('/orders', d);
export const getOrders  = () => API.get('/orders');

// Admin
export const getDashboard = ()      => API.get('/admin/dashboard');
export const getUsers     = ()      => API.get('/admin/users');
export const deleteUser   = id      => API.delete(`/admin/users/${id}`);

export default API;
