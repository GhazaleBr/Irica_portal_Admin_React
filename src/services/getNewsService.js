import api from './getapi';

/**
 * دریافت لیست اخبار پنل ادمین
 * Endpoint: GET /api/admin/news
 */
export const getNews = async (params = {}) => {
  try {
    const {
      Search,
      CategoryId,
      Featured,
      Page = 1,
      PageSize = 10, // پیش‌فرض ۱۰ عدد در هر صفحه
    } = params;

    const response = await api.get('/admin/news', {
      params: {
        // اگر سرچ تعریف شده باشد، حتی اگر رشته خالی '' باشد ارسال می‌شود تا کل اخبار بیاید
        Search: Search !== undefined ? Search : undefined,
        CategoryId: CategoryId || undefined,
        Featured: Featured !== undefined ? Featured : undefined,
        Page: Page || 1,
        PageSize: PageSize || 10,
      },
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching admin news from:', error.config?.url, error);
    throw error;
  }
};
