import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - add auth token
api.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().token;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Only redirect to login if user is on an admin page
            const isAdminPage = window.location.pathname.startsWith('/admin');
            if (isAdminPage) {
                useAuthStore.getState().clearAuth();
                window.location.href = '/admin/login';
            }
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    login: (email, password) => api.post('/auth/login', { email, password }),
    logout: () => api.post('/auth/logout'),
    me: () => api.get('/auth/me'),
    changePassword: (currentPassword, newPassword) =>
        api.post('/auth/change-password', { currentPassword, newPassword }),
};

// Events API
export const eventsAPI = {
    getAll: (params) => api.get('/events', { params }),
    getById: (id) => api.get(`/events/${id}`),
    create: (data) => api.post('/events', data),
    update: (id, data) => api.put(`/events/${id}`, data),
    approve: (id, data = {}) => api.patch(`/events/${id}/approve`, data),
    delete: (id) => api.delete(`/events/${id}`),
    getStatistics: (id) => api.get(`/events/${id}/statistics`),
};

// Agenda API
export const agendaAPI = {
    getAll: (params) => api.get('/agenda', { params }),
    create: (data) => api.post('/agenda', data),
    update: (id, data) => api.put(`/agenda/${id}`, data),
    delete: (id) => api.delete(`/agenda/${id}`),
};

// Photos API
export const photosAPI = {
    upload: (formData, onUploadProgress) =>
        api.post('/photos/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress,
            timeout: 0,
        }),
    getByEvent: (eventId, params) => api.get(`/photos/event/${eventId}`, { params }),
    getGallery: (eventId, params) => api.get(`/photos/event/${eventId}/gallery`, { params }),
    getById: (id) => api.get(`/photos/${id}`),
    delete: (id) => api.delete(`/photos/${id}`),
    getDownloadUrl: (id) => api.get(`/photos/${id}/download`),
    retryProcessing: (id) => api.post(`/photos/${id}/retry`),
};

export const videosAPI = {
    start: data => api.post('/videos/uploads', data),
    part: (id, partNumber, blob, onUploadProgress) => api.put(`/videos/uploads/${id}/parts/${partNumber}`, blob, {
        headers: { 'Content-Type': 'application/octet-stream' }, onUploadProgress, timeout: 180000,
    }),
    complete: (id, parts) => api.post(`/videos/uploads/${id}/complete`, { parts }),
    status: id => api.get(`/videos/${id}/status`),
    cancel: id => api.delete(`/videos/uploads/${id}`),
    retry: id => api.post(`/photos/${id}/retry`),
};

// Search API
export const searchAPI = {
    searchByFace: (formData) =>
        api.post('/search/face', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
    searchByEvent: (eventId, params) => api.get(`/search/event/${eventId}`, { params }),
    getStatistics: () => api.get('/search/statistics'),
    getSalesStatistics: (params) => api.get('/search/sales-statistics', { params }),
};

// Orders API
export const ordersAPI = {
    getCourtesies: (params, signal) => api.get('/orders/courtesy', { params, signal }),
    deleteCourtesy: (orderId) => api.delete(`/orders/courtesy/${orderId}`),
    createCourtesy: (data) => api.post('/orders/courtesy', data),
    getByEvent: (eventId) => api.get(`/orders/event/${eventId}`),
    syncWithAsaas: (orderId) => api.post(`/orders/${orderId}/sync-asaas`),
    previewPhotoUpdate: (orderId, eventId, data) => api.post(`/orders/${orderId}/events/${eventId}/photo-updates/preview`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
    }),
    confirmPhotoUpdate: (orderId, eventId, data) => api.post(`/orders/${orderId}/events/${eventId}/photo-updates/confirm`, data),
};

// Users API (organizadores management + search)
export const usersAPI = {
    getAll: (params) => api.get('/users', { params }),
    searchOrganizers: (q) => api.get('/users/search-organizers', { params: { q } }),
    searchPhotographers: (q) => api.get('/users/search-photographers', { params: { q } }),
    create: (data) => api.post('/users', data),
    update: (id, data) => api.patch(`/users/${id}`, data),
    toggleActive: (id) => api.patch(`/users/${id}/toggle-active`),
};

// Withdrawals API (resgates do organizador)
export const withdrawalsAPI = {
    getBalance: (eventId) => api.get(`/withdrawals/balance/${eventId}`),
    create: (data) => api.post('/withdrawals', data),
    getAll: (params) => api.get('/withdrawals', { params }),
    updateStatus: (id, data) => api.patch(`/withdrawals/${id}/status`, data),
};

export default api;
