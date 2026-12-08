import React, { useId, useRef, useState } from "react";
import {
  searchBanners,
  deactivateBanner,
} from "../../services/mediaService";
import "./BannerDeactivation.css";

export default function BannerDeactivation({ mediaModel }) {
  const titleInputId = useId();
  const requestInProgress = useRef(false);

  const [title, setTitle] = useState("");
  const [resultTitle, setResultTitle] = useState(null);
  const [rows, setRows] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isBusy = isSearching || deactivatingId !== null;

  async function handleSearch(event) {
    event.preventDefault();
    if (requestInProgress.current) return;

    const submittedTitle = title.trim();
    setError("");
    setNotice("");

    if (!submittedTitle) {
      setError("لطفاً عنوان بنر یا بخشی از آن را وارد کنید.");
      return;
    }

    requestInProgress.current = true;
    setIsSearching(true);
    setRows([]);
    setResultTitle(null);

    try {
      const results = await searchBanners({
        model: mediaModel,
        title: submittedTitle,
      });
      setRows(results);
      setResultTitle(submittedTitle);
    } catch (err) {
      setError(
        err.response?.data?.message || "دریافت نتایج جستجو انجام نشد."
      );
    } finally {
      requestInProgress.current = false;
      setIsSearching(false);
    }
  }

  async function handleDeactivate(banner) {
    if (requestInProgress.current || banner.isActive !== true) return;

    const confirmed = window.confirm(
      `بنر «${banner.title}» با شناسهٔ ${banner.id} غیرفعال شود؟`
    );
    if (!confirmed) return;

    requestInProgress.current = true;
    setDeactivatingId(banner.id);
    setError("");
    setNotice("");

    try {
      await deactivateBanner({ model: mediaModel, id: banner.id });
      setRows((previousRows) =>
        previousRows.map((row) =>
          row.id === banner.id ? { ...row, isActive: false } : row
        )
      );
      setNotice(`بنر «${banner.title}» غیرفعال شد.`);
    } catch (err) {
      setError(
        err.response?.data?.message || "غیرفعال‌سازی بنر انجام نشد."
      );
    } finally {
      requestInProgress.current = false;
      setDeactivatingId(null);
    }
  }

  return (
    <section className="banner-deactivation" dir="rtl">
      <h2>جستجو و غیرفعال‌سازی بنر</h2>

      <form className="banner-deactivation__search" onSubmit={handleSearch}>
        <div className="banner-deactivation__field">
          <label htmlFor={titleInputId}>عنوان بنر</label>
          <input
            id={titleInputId}
            type="search"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="عنوان یا بخشی از آن را وارد کنید"
            dir="auto"
            required
          />
        </div>
        <button type="submit" disabled={isBusy}>
          {isSearching ? "در حال جستجو…" : "جستجو"}
        </button>
      </form>

      {error && <p className="banner-deactivation__error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}

      {resultTitle !== null && (
        <div aria-busy={isBusy}>
          {rows.length === 0 ? (
            <p role="status">بنری با عنوان «{resultTitle}» پیدا نشد.</p>
          ) : (
            <div className="banner-deactivation__table-wrap">
              <table>
                <caption>نتایج جستجوی «{resultTitle}» ({rows.length})</caption>
                <thead>
                  <tr>
                    <th scope="col">عنوان بنر</th>
                    <th scope="col">شناسه</th>
                    <th scope="col">وضعیت</th>
                    <th scope="col">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((banner) => (
                    <tr key={banner.id}>
                      <th scope="row"><bdi>{banner.title}</bdi></th>
                      <td><bdi>{banner.id}</bdi></td>
                      <td>
                        {banner.isActive === true && "فعال"}
                        {banner.isActive === false && "غیرفعال"}
                        {typeof banner.isActive !== "boolean" && "نامشخص"}
                      </td>
                      <td>
                        {banner.isActive === true && (
                          <button
                            type="button"
                            className="banner-deactivation__action"
                            disabled={isBusy}
                            aria-label={`غیرفعال‌سازی بنر ${banner.title} با شناسهٔ ${banner.id}`}
                            onClick={() => handleDeactivate(banner)}
                          >
                            {deactivatingId === banner.id
                              ? "در حال ثبت…"
                              : "غیرفعال‌سازی"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
