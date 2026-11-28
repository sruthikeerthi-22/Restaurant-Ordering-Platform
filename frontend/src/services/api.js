import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cravecraft_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.error || error?.message || fallback
}

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.put('/auth/profile', payload),
}

export const publicAPI = {
  getCategories: () => api.get('/categories'),
  getHighlights: () => api.get('/platform/highlights'),
  getRestaurants: (params) => api.get('/restaurants', { params }),
  getRestaurantDetail: (id) => api.get(`/restaurants/${id}`),
  getPopularItems: (params) => api.get('/popular-items', { params }),
}

export const customerAPI = {
  getAddresses: () => api.get('/customer/addresses'),
  createAddress: (payload) => api.post('/customer/addresses', payload),
  updateAddress: (id, payload) => api.put(`/customer/addresses/${id}`, payload),
  deleteAddress: (id) => api.delete(`/customer/addresses/${id}`),
}

export const ordersAPI = {
  createOrder: (payload) => api.post('/orders', payload),
  getMyOrders: () => api.get('/orders'),
  getOrderDetail: (id) => api.get(`/orders/${id}`),
  cancelOrder: (id) => api.post(`/orders/${id}/cancel`),
  submitReview: (id, payload) => api.post(`/orders/${id}/review`, payload),
}

export const ownerAPI = {
  getRestaurant: () => api.get('/owner/restaurant'),
  registerRestaurant: (payload) => api.post('/owner/restaurant', payload),
  updateRestaurant: (payload) => api.put('/owner/restaurant', payload),
  getDashboard: () => api.get('/owner/dashboard'),
  getFoodCategories: () => api.get('/owner/food-categories'),
  createFoodCategory: (payload) => api.post('/owner/food-categories', payload),
  updateFoodCategory: (id, payload) => api.put(`/owner/food-categories/${id}`, payload),
  deleteFoodCategory: (id) => api.delete(`/owner/food-categories/${id}`),
  getMenu: () => api.get('/owner/menu'),
  createMenuItem: (payload) => api.post('/owner/menu', payload),
  updateMenuItem: (id, payload) => api.put(`/owner/menu/${id}`, payload),
  toggleAvailability: (id, is_available) =>
    api.patch(`/owner/menu/${id}/availability`, { is_available }),
  deleteMenuItem: (id) => api.delete(`/owner/menu/${id}`),
  uploadImage: (file) => {
    const formData = new FormData()
    formData.append('image', file)
    return api.post('/owner/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  getOrders: (params) => api.get('/owner/orders', { params }),
  updateOrderStatus: (id, status) => api.patch(`/owner/orders/${id}/status`, { status }),
}

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUserActive: (id) => api.patch(`/admin/users/${id}/toggle-active`),
  getRestaurants: (params) => api.get('/admin/restaurants', { params }),
  updateRestaurantApproval: (id, approval_status) =>
    api.patch(`/admin/restaurants/${id}/approval`, { approval_status }),
  toggleRestaurantActive: (id) => api.patch(`/admin/restaurants/${id}/toggle-active`),
  toggleRestaurantFeatured: (id) => api.patch(`/admin/restaurants/${id}/toggle-featured`),
  getOrders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, status) => api.patch(`/admin/orders/${id}/status`, { status }),
  getActivity: () => api.get('/admin/activity'),
}

export default api
