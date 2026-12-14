import api from './api';

const getAuthHeaders = (extraHeaders = {}) => {
  const token =
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('accessToken') ||
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken');

  return {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...extraHeaders,
    },
  };
};

/**
 * ۱. آپلود فایل پیوست در مدیا سرور
 * @param {File} file 
 * @param {string} title 
 * @param {string} description 
 * @param {string} model 
 */
export const uploadDirectiveMedia = async (file, title, description = '', model = 'directive') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('title', (title || file.name).substring(0, 200));

  if (description) {
    formData.append('description', description.substring(0, 500));
  }

  // مقداردهی deactivateAt با تاریخ و زمان جاری
  formData.append('deactivateAt', new Date().toISOString());

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext);
  if (isImage) {
    formData.append('imageTypeId', 2);
  }

  const response = await api.post(
    `/admin/media/upload/${model}`,
    formData,
    getAuthHeaders({ 'Content-Type': 'multipart/form-data' })
  );

  return response.data;
};

/**
 * ۲. ایجاد بخشنامه / قانون
 * @param {Object} payload 
 */
export const postDirective = async (payload) => {
  const response = await api.post('/admin/laws', payload, getAuthHeaders());
  return response.data;
};

/**
 * ۳. انتساب فایل آپلود شده به بخشنامه / قانون
 */
export const assignFileToDirective = async (payload) => {
  const response = await api.post('/admin/laws/attachments', payload, getAuthHeaders());
  return response.data;
};

/**
 * ۴. دریافت تمام بخشنامه‌ها
 * بر اساس اندپوینت GET /admin/laws
 */
export const searchDirectives = async (params = {}) => {
  const response = await api.get('/admin/laws', {
    ...getAuthHeaders(),
    params: params, // در صورت پشتیبانی سرور از کوئری پارامترها
  });
  return response.data;
};

/**
 * ۵. دریافت یک بخشنامه با شناسه
 */
export const getDirectiveById = async (id) => {
  const response = await api.get(`/admin/laws/${id}`, getAuthHeaders());
  return response.data;
};

/**
 * ۶. غیرفعالسازی / ابطال بخشنامه
 * (توجه: متد و اندپوینت دقیق بر اساس روت بک‌اند شما تنظیم می‌شود)
 */
/**
 * ۶. غیرفعالسازی / ابطال بخشنامه
 * بر اساس اندپوینت POST /admin/laws/{id}/deactivate
 * @param {string|number|Object} idOrPayload - شناسه بخشنامه یا آبجکت حاوی id
 */
export const deactivateDirective = async (idOrPayload) => {
  const id = typeof idOrPayload === 'object' 
    ? (idOrPayload?.lawId || idOrPayload?.id) 
    : idOrPayload;

  // اگر baseURL شما شامل /api نیست، پیشوند /api را اضافه کنید: `/api/admin/laws/${id}/deactivate`
  const response = await api.post(`/admin/laws/${id}/deactivate`, {}, getAuthHeaders());
  return response.data;
};
