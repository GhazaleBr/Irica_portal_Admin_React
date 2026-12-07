import React, { useState } from "react";
import "./FormBuilder.css";
import "./FormDeactivate.css";

const SEARCH_FIELDS = [
  { name: "date", label: "تاریخ ایجاد", type: "date" },
  { name: "formId", label: "شناسه فرم", type: "text", dir: "ltr" },
  { name: "titleFa", label: "عنوان فرم", type: "text" },
];

const EMPTY_FILTERS = { date: "", formId: "", titleFa: "" };

function getErrorMessage(error, fallback) {
  const message = error?.response?.data?.message;

  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message) && message.length) return message.join("، ");
  return fallback;
}

export default function FormDeactivate({ searchForms, deactivateForm }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [forms, setForms] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [pendingId, setPendingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isBusy = isSearching || pendingId !== null;

  function handleFilterChange(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  async function handleSearch(event) {
    event.preventDefault();
    if (isBusy) return;

    const params = Object.fromEntries(
      Object.entries(filters)
        .map(([name, value]) => [name, value.trim()])
        .filter(([, value]) => value !== "")
    );

    setIsSearching(true);
    setForms(null);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const results = await searchForms(params);
      if (!Array.isArray(results)) {
        setErrorMessage("ساختار پاسخ جستجو معتبر نیست.");
        return;
      }
      setForms(results);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "جستجوی فرم‌ها انجام نشد."));
    } finally {
      setIsSearching(false);
    }
  }

  async function handleDeactivate(form) {
    if (isBusy || form.isActive !== true) return;

    const title = form.titleFa?.trim() || `فرم ${form.id}`;
    if (!window.confirm(`«${title}» غیرفعال شود؟`)) return;

    setPendingId(form.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await deactivateForm(form.id);
      setForms((current) =>
        current.map((item) =>
          item.id === form.id ? { ...item, isActive: false } : item
        )
      );
      setSuccessMessage(`«${title}» غیرفعال شد.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "غیرفعال‌سازی فرم انجام نشد."));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="fb fb-stack" dir="rtl" lang="fa">
      <header className="fb-header">
        <h1>جستجو و غیرفعال‌سازی فرم‌ها</h1>
      </header>

      <form className="fb-card fb-stack" onSubmit={handleSearch}>
        <div className="fb-editor-grid">
          {SEARCH_FIELDS.map(({ name, label, type, dir }) => (
            <label key={name} className="fb-group">
              <span>{label}</span>
              <input
                name={name}
                type={type}
                dir={dir}
                value={filters[name]}
                onChange={handleFilterChange}
                disabled={isBusy}
              />
            </label>
          ))}
        </div>

        <div className="fb-button-row">
          <button type="submit" className="fb-submit" disabled={isBusy}>
            {isSearching ? "در حال جستجو…" : "جستجو"}
          </button>
        </div>
      </form>

      {errorMessage && <p role="alert">{errorMessage}</p>}
      {successMessage && <p role="status">{successMessage}</p>}
      {forms?.length === 0 && <p className="fb-empty" role="status">فرمی یافت نشد.</p>}

      {forms?.length > 0 && (
        <div className="fb-card fb-deactivate-results" aria-busy={pendingId !== null}>
          <table className="fb-deactivate-table" aria-label="نتایج جستجوی فرم‌ها">
            <thead>
              <tr>
                <th scope="col">شناسه فرم</th>
                <th scope="col">عنوان فرم</th>
                <th scope="col">تاریخ ایجاد</th>
                <th scope="col">وضعیت</th>
                <th scope="col">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {forms.map((form) => (
                <tr key={form.id}>
                  <td><bdi>{form.id}</bdi></td>
                  <td>{form.titleFa || "بدون عنوان"}</td>
                  <td><bdi>{form.createdAt?.slice(0, 10) || "—"}</bdi></td>
                  <td>
                    {typeof form.isActive === "boolean"
                      ? form.isActive ? "فعال" : "غیرفعال"
                      : "نامشخص"}
                  </td>
                  <td>
                    {form.isActive === true ? (
                      <button
                        type="button"
                        className="fb-danger"
                        disabled={isBusy}
                        aria-label={`غیرفعال‌سازی فرم ${form.titleFa || form.id}`}
                        onClick={() => handleDeactivate(form)}
                      >
                        {pendingId === form.id ? "در حال غیرفعال‌سازی…" : "غیرفعال‌سازی"}
                      </button>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
