import api from './api';

export const formService = {
  // --- مدیریت فرم‌ها (Forms) ---
  manageForms: async (payload) => {
    const response = await api.post('admin/forms', payload);
    return response.data;
  },

  getOrUpdateFormById: async (id, payload) => {
    const response = await api.post(`admin/forms/${id}`, payload);
    return response.data;
  },

  deactivateForm: async (id, payload = {}) => {
    const response = await api.post(`admin/forms/${id}/deactivate`, payload);
    return response.data;
  },

  // --- مدیریت فیلدهای فرم (Fields) ---
  manageFields: async (payload) => {
    const response = await api.post('admin/forms/fields', payload);
    return response.data;
  },

  getOrUpdateFieldById: async (id, payload) => {
    const response = await api.post(`admin/forms/fields/${id}`, payload);
    return response.data;
  },

  deactivateField: async (id, payload = {}) => {
    const response = await api.post(`admin/forms/fields/${id}/deactivate`, payload);
    return response.data;
  },

  // --- مدیریت دسته‌بندی‌ها (Categories) ---
  manageCategories: async (payload) => {
    const response = await api.post('admin/forms/categories', payload);
    return response.data;
  },

  getOrUpdateCategoryById: async (id, payload) => {
    const response = await api.post(`admin/forms/categories/${id}`, payload);
    return response.data;
  },

  deactivateCategory: async (id, payload = {}) => {
    const response = await api.post(`admin/forms/categories/${id}/deactivate`, payload);
    return response.data;
  },

  // --- مدیریت نوع‌ها (Types) ---
  manageTypes: async (payload) => {
    const response = await api.post('admin/forms/types', payload);
    return response.data;
  },

  getOrUpdateTypeById: async (id, payload) => {
    const response = await api.post(`admin/forms/types/${id}`, payload);
    return response.data;
  },

  deactivateType: async (id, payload = {}) => {
    const response = await api.post(`admin/forms/types/${id}/deactivate`, payload);
    return response.data;
  },
};

export default formService;
