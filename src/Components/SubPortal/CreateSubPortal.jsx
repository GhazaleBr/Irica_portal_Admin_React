import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  PlusCircle,
  Loader2,
  Settings,
  Globe,
  Plus,
  Trash2
} from 'lucide-react';
import './CreateSubPortal.css';

const INITIAL_FORM = {
  title: '',
  slug: '',
  customDomain: '',
  adminEmail: '',
  description: ''
};

const INITIAL_PAGE_CONFIG = {
  menus: [],
  newsEvents: [],
  systems: []
};

const createRow = (fields) => ({
  _key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  ...fields
});

const serializeRows = (rows) =>
  rows
    .map(({ _key, ...row }) => row)
    .filter((row) =>
      Object.values(row).some((value) => String(value ?? '').trim() !== '')
    );

export default function CreateSubPortal({
  onSuccess,
  onCancel,
  apiEndpoint = '/api/subportals'
}) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [pageConfig, setPageConfig] = useState(INITIAL_PAGE_CONFIG);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('access');

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'نام زیرپورتال الزامی است.';
    }

    if (!formData.slug.trim()) {
      newErrors.slug = 'شناسه مسیر (Slug) الزامی است.';
    } else if (!/^[a-z0-9-]+$/.test(formData.slug)) {
      newErrors.slug = 'فقط حروف کوچک انگلیسی، اعداد و خط تیره (-) مجاز است.';
    }

    if (formData.adminEmail && !/\S+@\S+\.\S+/.test(formData.adminEmail)) {
      newErrors.adminEmail = 'فرمت ایمیل نامعتبر است.';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setActiveTab('access');
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const addPageItem = (section, fields) => {
    setPageConfig((prev) => ({
      ...prev,
      [section]: [...prev[section], createRow(fields)]
    }));
  };

  const updatePageItem = (section, key, field, value) => {
    setPageConfig((prev) => ({
      ...prev,
      [section]: prev[section].map((item) =>
        item._key === key ? { ...item, [field]: value } : item
      )
    }));
  };

  const removePageItem = (section, key) => {
    setPageConfig((prev) => ({
      ...prev,
      [section]: prev[section].filter((item) => item._key !== key)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const payload = {
        title: formData.title.trim(),
        slug: formData.slug.trim().toLowerCase(),
        customDomain: formData.customDomain.trim() || null,
        adminEmail: formData.adminEmail.trim() || null,
        description: formData.description.trim() || null,
        pageConfig: {
          menus: serializeRows(pageConfig.menus),
          newsEvents: serializeRows(pageConfig.newsEvents),
          systems: serializeRows(pageConfig.systems)
        }
      };

      const response = await axios.post(apiEndpoint, payload);

      toast.success('زیرپورتال با موفقیت ایجاد گردید.');
      setFormData(INITIAL_FORM);
      setPageConfig(INITIAL_PAGE_CONFIG);

      if (typeof onSuccess === 'function') {
        onSuccess(response.data);
      }
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        'خطا در برقراری ارتباط با سرور و ایجاد زیرپورتال.';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="subportal-wrapper">
      <div className="subportal-header">
        <h2>تعریف زیرپورتال جدید</h2>
        <p>مشخصات دسترسی و محتوای اولیه صفحه وب را وارد نمایید.</p>
      </div>

      <div className="tabs-nav" role="tablist" aria-label="تنظیمات زیرپورتال">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'access'}
          className={`tab-btn ${activeTab === 'access' ? 'active' : ''}`}
          onClick={() => setActiveTab('access')}
        >
          <Settings size={18} />
          <span>تنظیمات دسترسی</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'page'}
          className={`tab-btn ${activeTab === 'page' ? 'active' : ''}`}
          onClick={() => setActiveTab('page')}
        >
          <Globe size={18} />
          <span>تنظیمات صفحه وب</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="subportal-form" noValidate>
        {activeTab === 'access' && (
          <div className="tab-pane" role="tabpanel">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="title">عنوان زیرپورتال *</label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  className={`form-input ${errors.title ? 'is-invalid' : ''}`}
                  placeholder="مثال: پورتال امور گمرکی غرب"
                  value={formData.title}
                  onChange={handleChange}
                />
                {errors.title && (
                  <span className="error-text">{errors.title}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="slug">شناسه مسیر (URL Slug) *</label>
                <input
                  id="slug"
                  name="slug"
                  type="text"
                  dir="ltr"
                  className={`form-input ltr-input ${
                    errors.slug ? 'is-invalid' : ''
                  }`}
                  placeholder="e.g. west-customs"
                  value={formData.slug}
                  onChange={handleChange}
                />
                {errors.slug && (
                  <span className="error-text">{errors.slug}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="customDomain">دامنه اختصاصی (اختیاری)</label>
                <input
                  id="customDomain"
                  name="customDomain"
                  type="text"
                  dir="ltr"
                  className="form-input ltr-input"
                  placeholder="e.g. customs.domain.ir"
                  value={formData.customDomain}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="adminEmail">ایمیل مدیر زیرپورتال</label>
                <input
                  id="adminEmail"
                  name="adminEmail"
                  type="email"
                  dir="ltr"
                  className={`form-input ltr-input ${
                    errors.adminEmail ? 'is-invalid' : ''
                  }`}
                  placeholder="admin@domain.ir"
                  value={formData.adminEmail}
                  onChange={handleChange}
                />
                {errors.adminEmail && (
                  <span className="error-text">{errors.adminEmail}</span>
                )}
              </div>

              <div className="form-group full-width">
                <label htmlFor="description">توضیحات و یادداشت</label>
                <textarea
                  id="description"
                  name="description"
                  rows="3"
                  className="form-textarea"
                  placeholder="توضیحات تکمیلی پیرامون حوزه اختیارات یا واحدهای مرتبط..."
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'page' && (
          <div className="tab-pane page-builder" role="tabpanel">
            {/* منوها */}
            <section className="builder-section">
              <div className="builder-section-header">
                <div>
                  <h3>منوهای صفحه</h3>
                  <p>عنوان منو و نشانی مقصد آن را تعریف کنید.</p>
                </div>

                <button
                  type="button"
                  className="add-item-btn"
                  onClick={() =>
                    addPageItem('menus', { label: '', url: '' })
                  }
                >
                  <Plus size={16} />
                  افزودن منو
                </button>
              </div>

              {pageConfig.menus.length === 0 && (
                <p className="builder-empty">هنوز منویی اضافه نشده است.</p>
              )}

              {pageConfig.menus.map((item, index) => (
                <div className="builder-card" key={item._key}>
                  <div className="builder-card-header">
                    <strong>منو {index + 1}</strong>
                    <button
                      type="button"
                      className="remove-item-btn"
                      aria-label={`حذف منو ${index + 1}`}
                      onClick={() => removePageItem('menus', item._key)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor={`menu-label-${item._key}`}>
                        عنوان منو
                      </label>
                      <input
                        id={`menu-label-${item._key}`}
                        className="form-input"
                        value={item.label}
                        placeholder="مثال: درباره ما"
                        onChange={(e) =>
                          updatePageItem(
                            'menus',
                            item._key,
                            'label',
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor={`menu-url-${item._key}`}>
                        نشانی مقصد
                      </label>
                      <input
                        id={`menu-url-${item._key}`}
                        dir="ltr"
                        className="form-input ltr-input"
                        value={item.url}
                        placeholder="/about یا https://example.ir"
                        onChange={(e) =>
                          updatePageItem(
                            'menus',
                            item._key,
                            'url',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* اخبار و رویدادها */}
            <section className="builder-section">
              <div className="builder-section-header">
                <div>
                  <h3>اخبار و رویدادها</h3>
                  <p>خبر یا رویداد موردنظر را برای نمایش در صفحه اضافه کنید.</p>
                </div>

                <button
                  type="button"
                  className="add-item-btn"
                  onClick={() =>
                    addPageItem('newsEvents', {
                      type: 'news',
                      title: '',
                      date: '',
                      summary: '',
                      url: ''
                    })
                  }
                >
                  <Plus size={16} />
                  افزودن خبر یا رویداد
                </button>
              </div>

              {pageConfig.newsEvents.length === 0 && (
                <p className="builder-empty">
                  هنوز خبر یا رویدادی اضافه نشده است.
                </p>
              )}

              {pageConfig.newsEvents.map((item, index) => (
                <div className="builder-card" key={item._key}>
                  <div className="builder-card-header">
                    <strong>مورد {index + 1}</strong>
                    <button
                      type="button"
                      className="remove-item-btn"
                      aria-label={`حذف مورد ${index + 1}`}
                      onClick={() =>
                        removePageItem('newsEvents', item._key)
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor={`news-type-${item._key}`}>نوع</label>
                      <select
                        id={`news-type-${item._key}`}
                        className="form-input"
                        value={item.type}
                        onChange={(e) =>
                          updatePageItem(
                            'newsEvents',
                            item._key,
                            'type',
                            e.target.value
                          )
                        }
                      >
                        <option value="news">خبر</option>
                        <option value="event">رویداد</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor={`news-title-${item._key}`}>عنوان</label>
                      <input
                        id={`news-title-${item._key}`}
                        className="form-input"
                        value={item.title}
                        placeholder="عنوان خبر یا رویداد"
                        onChange={(e) =>
                          updatePageItem(
                            'newsEvents',
                            item._key,
                            'title',
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor={`news-date-${item._key}`}>تاریخ</label>
                      <input
                        id={`news-date-${item._key}`}
                        type="date"
                        className="form-input"
                        value={item.date}
                        onChange={(e) =>
                          updatePageItem(
                            'newsEvents',
                            item._key,
                            'date',
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor={`news-url-${item._key}`}>
                        نشانی مطلب (اختیاری)
                      </label>
                      <input
                        id={`news-url-${item._key}`}
                        dir="ltr"
                        className="form-input ltr-input"
                        value={item.url}
                        placeholder="https://example.ir/news"
                        onChange={(e) =>
                          updatePageItem(
                            'newsEvents',
                            item._key,
                            'url',
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group full-width">
                      <label htmlFor={`news-summary-${item._key}`}>
                        خلاصه یا توضیحات
                      </label>
                      <textarea
                        id={`news-summary-${item._key}`}
                        rows="2"
                        className="form-textarea"
                        value={item.summary}
                        placeholder="توضیح کوتاهی درباره خبر یا رویداد..."
                        onChange={(e) =>
                          updatePageItem(
                            'newsEvents',
                            item._key,
                            'summary',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* سامانه‌ها */}
            <section className="builder-section">
              <div className="builder-section-header">
                <div>
                  <h3>سامانه‌ها</h3>
                  <p>نام سامانه‌ها و در صورت نیاز نشانی دسترسی آن‌ها را وارد کنید.</p>
                </div>

                <button
                  type="button"
                  className="add-item-btn"
                  onClick={() =>
                    addPageItem('systems', { name: '', url: '' })
                  }
                >
                  <Plus size={16} />
                  افزودن سامانه
                </button>
              </div>

              {pageConfig.systems.length === 0 && (
                <p className="builder-empty">هنوز سامانه‌ای اضافه نشده است.</p>
              )}

              {pageConfig.systems.map((item, index) => (
                <div className="builder-card" key={item._key}>
                  <div className="builder-card-header">
                    <strong>سامانه {index + 1}</strong>
                    <button
                      type="button"
                      className="remove-item-btn"
                      aria-label={`حذف سامانه ${index + 1}`}
                      onClick={() => removePageItem('systems', item._key)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor={`system-name-${item._key}`}>
                        نام سامانه
                      </label>
                      <input
                        id={`system-name-${item._key}`}
                        className="form-input"
                        value={item.name}
                        placeholder="مثال: سامانه پیگیری"
                        onChange={(e) =>
                          updatePageItem(
                            'systems',
                            item._key,
                            'name',
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor={`system-url-${item._key}`}>
                        نشانی سامانه (اختیاری)
                      </label>
                      <input
                        id={`system-url-${item._key}`}
                        dir="ltr"
                        className="form-input ltr-input"
                        value={item.url}
                        placeholder="https://example.ir"
                        onChange={(e) =>
                          updatePageItem(
                            'systems',
                            item._key,
                            'url',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        <div className="form-actions">
          {onCancel && (
            <button
              type="button"
              className="btn-cancel"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              انصراف
            </button>
          )}

          <button type="submit" className="btn-submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                در حال ثبت...
              </>
            ) : (
              <>
                <PlusCircle size={16} />
                ایجاد زیرپورتال
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
