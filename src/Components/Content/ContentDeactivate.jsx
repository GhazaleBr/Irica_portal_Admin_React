import React, { useState } from "react";
import { toast } from "react-toastify";
//import { CONTENT_CATEGORIES } from "./contentCategories";
import "./ContentAddForm.css";
import "./ContentDeactivate.css";

const INITIAL_FILTERS = { title: "", publishDate: "", category: "" };



function getErrorMessage(error, fallback) {
  const { message, detail } = error?.response?.data ?? {};
  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message) && message.length) return message.join("، ");
  if (typeof detail === "string" && detail.trim()) return detail;
  return fallback;
}

export default function ContentDeactivate({ searchContents, deactivateContent }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [results, setResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedContent, setSelectedContent] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const isBusy = isSearching || isDeactivating;

  function handleChange({ target: { name, value } }) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function handleClear() {
    setFilters(INITIAL_FILTERS);
    setResults(null);
    setSelectedContent(null);
  }

  async function handleSearch(event) {
    event.preventDefault();
    if (isBusy) return;

    const params = Object.fromEntries(
      Object.entries(filters)
        .map(([name, value]) => [name, value.trim()])
        .filter(([, value]) => value !== "")
    );

    setSelectedContent(null);
    setResults(null);
    setIsSearching(true);

    try {
      const items = await searchContents(params);
      if (!Array.isArray(items)) {
        toast.error("ساختار پاسخ جستجوی محتوا معتبر نیست.");
        return;
      }
      setResults(items);
    } catch (error) {
      toast.error(getErrorMessage(error, "جستجوی محتوا انجام نشد."));
    } finally {
      setIsSearching(false);
    }
  }

  async function handleDeactivate() {
    if (isBusy || selectedContent?.isActive !== true) return;

    const { id, title } = selectedContent;
    setIsDeactivating(true);

    try {
      await deactivateContent(id);
      setResults((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isActive: false } : item
        )
      );
      setSelectedContent(null);
      toast.success(`«${title || `محتوای ${id}`}» غیرفعال شد.`);
    } catch (error) {
      toast.error(getErrorMessage(error, "غیرفعال‌سازی محتوا انجام نشد."));
    } finally {
      setIsDeactivating(false);
    }
  }

  return (
    <section className="content-page content-deactivate" dir="rtl" lang="fa">
      <div className="content-card">
        <header className="content-header">
          <h1 className="content-title">جستجو و غیرفعال‌سازی محتوا</h1>
        </header>

        <form className="content-form" onSubmit={handleSearch}>
          <div className="content-deactivate-filters">
            <label className="form-group">
              <span className="field-label">عنوان محتوا</span>
              <input
                name="title"
                type="text"
                dir="auto"
                className="form-input"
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

              </select>
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-clear" onClick={handleClear} disabled={isBusy}>
              پاک‌سازی
            </button>
            <button type="submit" className="btn-submit" disabled={isBusy}>
              {isSearching ? "در حال جستجو…" : "جستجو"}
            </button>
          </div>
        </form>

        {selectedContent && (
          <div className="content-deactivate-confirm">
            <p role="status">
              آیا «{selectedContent.title || `محتوای ${selectedContent.id}`}» غیرفعال شود؟
            </p>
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
        )}

        {results?.length === 0 && <p role="status">محتوایی یافت نشد.</p>}

        {results?.length > 0 && (
          <div className="content-deactivate-results">
            <table aria-label="نتایج جستجوی محتوا">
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
                {results.map((item) => (
                  <tr key={item.id}>
                    <td><bdi>{item.title || "بدون عنوان"}</bdi></td>
                    <td><bdi>{item.publishedAt?.slice(0, 10) || "—"}</bdi></td>
                    <td>{CATEGORY_LABELS.get(item.category) ?? (item.category || "—")}</td>
                    <td>
                      {item.isActive === true ? "فعال" : item.isActive === false ? "غیرفعال" : "نامشخص"}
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
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
