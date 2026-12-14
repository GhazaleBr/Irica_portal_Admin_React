import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-toastify";
import { contentService } from "../../services/ContentService"; // مسیر فایل سرویس را بر اساس ساختار پروژه خود بررسی کنید
import "./ContentAddForm.css";
import "./ContentDeactivate.css";

const INITIAL_FILTERS = { title: "", publishDate: "", category: "" };
const PAGE_SIZE = 10;

function getErrorMessage(error, fallback) {
  const { message, detail } = error?.response?.data ?? {};
  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message) && message.length) return message.join("، ");
  if (typeof detail === "string" && detail.trim()) return detail;
  return fallback;
}

export default function ContentDeactivate() {
  const [allContents, setAllContents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(false);
  const [selectedContent, setSelectedContent] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // دریافت تمام محتواها هنگام مانت شدن کامپوننت
  useEffect(() => {
    fetchContents();
  }, []);

  async function fetchContents() {
    setIsLoading(true);
    try {
      const response = await contentService.getAllContents();
      const data = Array.isArray(response) ? response : (response?.data ?? []);
      setAllContents(data);
    } catch (error) {
      toast.error(getErrorMessage(error, "دریافت اطلاعات محتواها انجام نشد."));
    } finally {
      setIsLoading(false);
    }
  }

  // تغییر مقادیر فیلترها (ریست کردن به صفحه ۱)
  function handleChange({ target: { name, value } }) {
    setFilters((current) => ({ ...current, [name]: value }));
    setCurrentPage(1);
  }

  // پاک‌سازی فیلترها
  function handleClear() {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
    setSelectedContent(null);
  }

  // استخراج دسته‌بندی‌های یکتا برای منوی کشویی
  const categoryOptions = useMemo(() => {
    const categories = allContents
      .map((item) => item.category?.name || item.categoryTitle || item.category)
      .filter((cat) => Boolean(cat) && typeof cat === "string");
    return Array.from(new Set(categories));
  }, [allContents]);

  // فیلتر کردن کلاینت‌ساید بر اساس عنوان، تاریخ انتشار و دسته‌بندی
  const filteredContents = useMemo(() => {
    return allContents.filter((item) => {
      // فیلتر عنوان
      if (filters.title.trim()) {
        const titleMatch = (item.title || "")
          .toLowerCase()
          .includes(filters.title.trim().toLowerCase());
        if (!titleMatch) return false;
      }

      // فیلتر تاریخ انتشار
      if (filters.publishDate) {
        const itemDate = (item.publishedAt || item.publishDate || "").slice(0, 10);
        if (itemDate !== filters.publishDate) return false;
      }

      // فیلتر دسته‌بندی
      if (filters.category) {
        const itemCategory = item.category?.name || item.categoryTitle || item.category || "";
        if (itemCategory !== filters.category) return false;
      }

      return true;
    });
  }, [allContents, filters]);

  // محاسبات صفحه‌بندی (Pagination)
  const totalPages = Math.ceil(filteredContents.length / PAGE_SIZE) || 1;
  const paginatedContents = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredContents.slice(start, start + PAGE_SIZE);
  }, [filteredContents, currentPage]);

  // درخواست غیرفعال‌سازی محتوا
  async function handleDeactivate() {
    if (isDeactivating || selectedContent?.isActive !== true) return;

    const { id, title } = selectedContent;
    setIsDeactivating(true);

    try {
      await contentService.deactivateContent(id);
      // به‌روزرسانی زنده وضعیت محتوا در استیت بدون نیاز به لود دوباره
      setAllContents((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isActive: false } : item
        )
      );
      setSelectedContent(null);
      toast.success(`«${title || `محتوای ${id}`}» با موفقیت غیرفعال شد.`);
    } catch (error) {
      toast.error(getErrorMessage(error, "غیرفعال‌سازی محتوا انجام نشد."));
    } finally {
      setIsDeactivating(false);
    }
  }

  const isBusy = isLoading || isDeactivating;

  return (
    <section className="content-page content-deactivate" dir="rtl" lang="fa">
      <div className="content-card">
        <header className="content-header">
          <h1 className="content-title">جستجو و غیرفعال‌سازی محتوا</h1>
        </header>

        {/* فیلترهای کلاینت‌ساید */}
        <div className="content-form">
          <div className="content-deactivate-filters">
            <label className="form-group">
              <span className="field-label">عنوان محتوا</span>
              <input
                name="title"
                type="text"
                dir="auto"
                className="form-input"
                placeholder="جستجو در عنوان..."
                value={filters.title}
                onChange={handleChange}
                disabled={isBusy}
              />
            </label>

            <label className="form-group">
              <span className="field-label">تاریخ انتشار</span>
              <input
                name="publishDate"
                type="date"
                className="form-input"
                value={filters.publishDate}
                onChange={handleChange}
                disabled={isBusy}
              />
            </label>

            <label className="form-group">
              <span className="field-label">طبقه‌بندی موضوعی</span>
              <select
                name="category"
                className="form-select"
                value={filters.category}
                onChange={handleChange}
                disabled={isBusy}
              >
                <option value="">همه طبقه‌بندی‌ها</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-clear"
              onClick={handleClear}
              disabled={isBusy}
            >
              پاک‌سازی فیلترها
            </button>
          </div>
        </div>

        {/* باکس تأیید غیرفعال‌سازی */}
        {selectedContent && (
          <div className="content-deactivate-confirm">
            <p role="status">
              آیا از غیرفعال‌سازی «{selectedContent.title || `محتوای ${selectedContent.id}`}» اطمینان دارید؟
            </p>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="btn-clear"
                onClick={() => setSelectedContent(null)}
                disabled={isBusy}
              >
                انصراف
              </button>
              <button
                type="button"
                className="content-deactivate-button"
                onClick={handleDeactivate}
                disabled={isBusy}
              >
                {isDeactivating ? "در حال غیرفعال‌سازی…" : "تأیید غیرفعال‌سازی"}
              </button>
            </div>
          </div>
        )}

        {/* وضعیت لودینگ اولیه */}
        {isLoading && <p role="status">در حال بارگذاری اطلاعات محتواها...</p>}

        {/* پیام عدم وجود دیتا */}
        {!isLoading && filteredContents.length === 0 && (
          <p role="status">محتوایی یافت نشد.</p>
        )}

        {/* جدول نمایش لیست به همراه ستون عملیات */}
        {!isLoading && filteredContents.length > 0 && (
          <div className="content-deactivate-results">
            <table aria-label="نتایج محتوا">
              <thead>
                <tr>
                  <th scope="col">عنوان</th>
                  <th scope="col">تاریخ انتشار</th>
                  <th scope="col">طبقه‌بندی</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {paginatedContents.map((item) => {
                  const categoryName =
                    item.category?.name ||
                    item.categoryTitle ||
                    (typeof item.category === "string" ? item.category : null) ||
                    "—";
                  const publishDate =
                    item.publishedAt?.slice(0, 10) ||
                    item.publishDate?.slice(0, 10) ||
                    "—";

                  return (
                    <tr key={item.id}>
                      <td><bdi>{item.title || "بدون عنوان"}</bdi></td>
                      <td><bdi>{publishDate}</bdi></td>
                      <td>{categoryName}</td>
                      <td>
                        <span className={`status-badge ${item.isActive ? "status-active" : "status-inactive"}`}>
                          {item.isActive === true ? "فعال" : item.isActive === false ? "غیرفعال" : "نامشخص"}
                        </span>
                      </td>
                      <td>
                        {item.isActive === true ? (
                          <button
                            type="button"
                            className="content-deactivate-button"
                            disabled={isBusy || selectedContent !== null}
                            aria-label={`غیرفعال‌سازی ${item.title || `محتوای ${item.id}`}`}
                            onClick={() => setSelectedContent(item)}
                          >
                            غیرفعال‌سازی
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="content-deactivate-button btn-disabled"
                            disabled
                          >
                            غیرفعال شده
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* کنترل‌های صفحه‌بندی (Pagination) */}
            <div
              className="pagination-controls"
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                marginTop: "16px",
              }}
            >
              <button
                type="button"
                className="btn-clear"
                disabled={currentPage === 1 || isBusy}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              >
                قبلی
              </button>

              <span>
                صفحه {currentPage} از {totalPages} (مجموع: {filteredContents.length} مورد)
              </span>

              <button
                type="button"
                className="btn-clear"
                disabled={currentPage >= totalPages || isBusy}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              >
                بعدی
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
