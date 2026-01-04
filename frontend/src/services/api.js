import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const api = {
  completeOnboarding: async () => {
    const response = await axios.post(`${API_URL}/auth/complete-onboarding`, {}, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Card Config
  getCardConfig: async (salespersonId, preview = false) => {
    const url = preview 
      ? `${API_URL}/card/config/${salespersonId}?preview=true`
      : `${API_URL}/card/config/${salespersonId}`;
    const response = await axios.get(url);
    return response.data;
  },

  updateCardConfig: async (config) => {
    const response = await axios.put(`${API_URL}/card/config`, config, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  uploadImage: async (file, imageType = 'logo') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('image_type', imageType);
    
    const response = await axios.post(`${API_URL}/upload/image?image_type=${imageType}`, formData, {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  deleteImage: async (imageType) => {
    const response = await axios.delete(`${API_URL}/upload/image/${imageType}`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  updateAppName: async (appName) => {
    const response = await axios.put(`${API_URL}/card/app-name`, { app_name: appName }, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  updatePin: async (pin) => {
    const response = await axios.put(`${API_URL}/card/pin`, { pin }, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Journey Config
  updateJourneyConfig: async (config) => {
    const response = await axios.put(`${API_URL}/journey/config`, config, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Customers
  registerCustomer: async (salespersonId, data) => {
    const response = await axios.post(`${API_URL}/customers/register/${salespersonId}`, data);
    return response.data;
  },

  getCustomers: async () => {
    const response = await axios.get(`${API_URL}/customers`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  getCustomer: async (customerId) => {
    const response = await axios.get(`${API_URL}/customers/${customerId}`);
    return response.data;
  },

  updateCustomerJourney: async (customerId, stage, answers) => {
    const response = await axios.put(`${API_URL}/customers/${customerId}/journey`, { stage, answers });
    return response.data;
  },

  toggleTopClient: async (customerId, isTop) => {
    const response = await axios.put(`${API_URL}/customers/${customerId}/top-client`, { is_top: isTop }, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  removeCustomer: async (customerId) => {
    const response = await axios.delete(`${API_URL}/customers/${customerId}`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Sales Tracker
  getSalesGoals: async () => {
    const response = await axios.get(`${API_URL}/sales/goals`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  updateSalesGoals: async (goals) => {
    const response = await axios.put(`${API_URL}/sales/goals`, goals, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  getActivities: async () => {
    const response = await axios.get(`${API_URL}/sales/activities`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  logActivity: async (activity) => {
    const response = await axios.post(`${API_URL}/sales/activities`, activity, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  getSalesStats: async () => {
    const response = await axios.get(`${API_URL}/sales/stats`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Payments
  createSetupCheckout: async () => {
    const response = await axios.post(`${API_URL}/payments/checkout/setup`, {}, {
      headers: { ...getAuthHeaders(), origin: window.location.origin }
    });
    return response.data;
  },

  createSubscriptionCheckout: async () => {
    const response = await axios.post(`${API_URL}/payments/checkout/subscription`, {}, {
      headers: { ...getAuthHeaders(), origin: window.location.origin }
    });
    return response.data;
  },

  getPaymentStatus: async (sessionId) => {
    const response = await axios.get(`${API_URL}/payments/status/${sessionId}`);
    return response.data;
  },

  getPaymentHistory: async () => {
    const response = await axios.get(`${API_URL}/payments/history`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Admin
  getAllSalespersons: async () => {
    const response = await axios.get(`${API_URL}/admin/salespersons`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  createDemoAccount: async (data) => {
    const response = await axios.post(`${API_URL}/admin/create-demo`, data, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  deleteSalesperson: async (salespersonId) => {
    const response = await axios.delete(`${API_URL}/admin/salespersons/${salespersonId}`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // Demo
  seedDemoData: async () => {
    const response = await axios.post(`${API_URL}/demo/seed`);
    return response.data;
  },

  clearDemoData: async () => {
    const response = await axios.delete(`${API_URL}/demo/clear`);
    return response.data;
  }
};
