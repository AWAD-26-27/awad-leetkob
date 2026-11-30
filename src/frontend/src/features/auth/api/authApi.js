import { api } from '../../../lib/apiClient.js';

export async function loginApi(username, password) {
  return api.post('/api/login', { username, password });
}

export async function fetchMe(token) {
  return api.get('/api/me', token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
}

export async function logoutApi() {
  return api.post('/api/logout');
}

export async function changePasswordApi(currentPassword, newPassword) {
  return api.post('/api/users/change-password', { currentPassword, newPassword });
}

export async function updateProfileApi(payload) {
  return api.put('/api/users/profile', payload);
}

export async function fetchUsersList() {
  return api.get('/api/users');
}

export async function createUserApi(payload) {
  return api.post('/api/users', payload);
}
