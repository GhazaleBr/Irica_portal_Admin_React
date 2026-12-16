// src/components/NewsList/NewsList.jsx
import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { getNews, deactivateNews } from "../../services/getNewsService";
import "./NewsList.css";

const EMPTY_FILTERS = {
  title: "",
  author: "",
  publishDate: "",
};

const getNewsIsActive = (item) => {
  // isActive محلی بعد از عملیات کاربر، اولویت دارد.
  if (typeof item.isActive === "boolean") {
    return item.isActive;
  }

  // وضعیت رسیده از پاسخ سرور
  if (typeof item.entityStatus?.isActive === "boolean") {
    return item.entityStatus.isActive;
  }

  // fallback در صورت نبودن فیلدهای بالا
  if (item.deactivateAt !== undefined) {
    return item.deactivateAt === null || item.deactivateAt === "";
  }

  // در صورت نامشخص بودن وضعیت، فعال فرض نمی‌کنیم.
  return false;
};

const NewsList = ({ onSelectEdit, onSelectView }) => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);

  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const fetchNewsList = useCallback(
    async (pageToLoad = 1, activeFilters = appliedFilters) => {
      setLoading(true);

      try {
        const response = await getNews({
          Search: activeFilters.title.trim() || undefined,
          Page: pageToLoad,
          PageSize: pageSize,
        });

        let rawItems = [];
        let total = 0;

        if (Array.isArray(response)) {
          rawItems = response;
          total = response.length;
        } else if (Array.isArray(response?.items)) {
          rawItems = response.items;
          total =
            response.totalCount ??
            response.total ??
            response.items.length;
        } else if (Array.isArray(response?.data)) {
          rawItems = response.data;
          total =
            response.totalCount ??
            response.total ??
            response.data.length;
        } else if (Array.isArray(response?.result)) {
          rawItems = response.result;
          total =
            response.totalCount ??
            response.total ??
            response.result.length;
        }

        let filteredItems = rawItems;

        if (activeFilters.author.trim()) {
          const authorQuery = activeFilters.author.trim().toLowerCase();

          filteredItems = filteredItems.filter((item) =>
            String(item.author || item.creator || "")
              .toLowerCase()
              .includes(authorQuery)
          );
        }

        if (activeFilters.publishDate) {
          filteredItems = filteredItems.filter((item) => {
            const itemDate = item.publishDate || item.createdAt || "";
            return itemDate.startsWith(activeFilters.publishDate);
          });
        }

        setNewsList(filteredItems);

        if (activeFilters.author.trim() || activeFilters.publishDate) {
          setTotalCount(filteredItems.length);
        } else {
          setTotalCount(total);
        }
      } catch (error) {
        console.error("خطا در دریافت لیست اخبار:", error);

        const errorMsg =
          error?.response?.data?.message ||
          error?.response?.data?.title ||
          "خطا در دریافت لیست اخبار از سرور.";

        toast.error(errorMsg);
        setNewsList([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    },
    [appliedFilters]
  );

  useEffect(() => {
    fetchNewsList(1, EMPTY_FILTERS);
  }, [fetchNewsList]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFilters((previousFilters) => ({
      ...previousFilters,
      [name]: value,
    }));
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    const nextFilters = { ...filters };

    setCurrentPage(1);
    setAppliedFilters(nextFilters);
    fetchNewsList(1, nextFilters);
  };

  const handleResetFilters = () => {
    const resetValues = { ...EMPTY_FILTERS };

    setFilters(resetValues);
    setAppliedFilters(resetValues);
    setCurrentPage(1);
    fetchNewsList(1, resetValues);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    fetchNewsList(newPage, appliedFilters);
  };

  const processDeactivate = async (newsItem) => {
    setActionLoadingId(newsItem.id);

    try {
      await deactivateNews(newsItem.id);

      setNewsList((previousList) =>
        previousList.map((item) =>
          item.id === newsItem.id
            ? {
                ...item,
                isActive: false,
                entityStatus: item.entityStatus
                  ? {
                      ...item.entityStatus,
                      isActive: false,
                      titleFa: "غیرفعال",
                    }
                  : item.entityStatus,
              }
            : item
        )
      );

      toast.success("خبر با موفقیت غیرفعال شد.");
    } catch (error) {
      console.error("خطا در غیرفعال‌سازی خبر:", error);

      const errorMsg =
        error?.response?.data?.message ||
        error?.response?.data?.title ||
        "خطا در غیرفعال‌سازی خبر از سرور.";

      toast.error(errorMsg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeactivate = (newsItem) => {
    const title =
      newsItem.title ||
      newsItem.titleFa ||
      newsItem.titleEn ||
      "بدون عنوان";

    toast(
      ({ closeToast }) => (
        <div className="modal-confirm-dialog" dir="rtl">
          <h3 className="modal-confirm-title">تأیید غیرفعال‌سازی</h3>

          <p className="modal-confirm-desc">
            آیا از غیرفعال‌سازی «{title}» اطمینان دارید؟
          </p>

          <div className="modal-confirm-actions">
            <button
              type="button"
              className="modal-btn modal-btn--confirm"
              onClick={() => {
                closeToast();
                processDeactivate(newsItem);
              }}
            >
              تأیید غیرفعال‌سازی
            </button>

            <button
              type="button"
              className="modal-btn modal-btn--cancel"
              onClick={closeToast}
            >
              انصراف
            </button>
          </div>
        </div>
      ),
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        closeButton: false,
        draggable: false,
        hideProgressBar: true,
        className: "center-modal-toast",
        onOpen: () => document.body.classList.add("news-confirm-open"),
        onClose: () => document.body.classList.remove("news-confirm-open"),
      }
    );
  };

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div className="news-list-page" dir="rtl">
      <div className="news-list-container">
        <header className="news-list-header">
          <div>
            <h1 className="page-title">مدیریت و جستجوی اخبار</h1>
            <p className="page-subtitle">
              فیلتر چندگانه بر حسب عنوان، نام نویسنده و تاریخ انتشار
            </p>
          </div>

          <div className="header-badge">
            تعداد کل: {totalCount} مورد
          </div>
        </header>

        <div className="panel-box filter-panel">
          <div className="panel-box-header">
            <h3>فیلترهای جستجو</h3>
            <span className="panel-hint">
              (در صورت خالی بودن ورودی‌ها، کلیه اخبار نمایش داده می‌شوند)
            </span>
          </div>

          <form onSubmit={handleSearchSubmit} className="filter-form">
            <div className="filter-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="news-title">
                  عنوان خبر
                </label>
                <input
                  id="news-title"
                  type="text"
                  name="title"
                  className="form-input"
                  placeholder="جستجو در متن یا عنوان..."
                  value={filters.title}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="news-author">
                  نویسنده
                </label>
                <input
                  id="news-author"
                  type="text"
                  name="author"
                  className="form-input"
                  placeholder="نام نویسنده..."
                  value={filters.author}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="news-publish-date">
                  تاریخ انتشار
                </label>
                <input
                  id="news-publish-date"
                  type="date"
                  name="publishDate"
                  className="form-input"
                  value={filters.publishDate}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="filter-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleResetFilters}
                disabled={loading}
              >
                پاک‌سازی فیلترها
              </button>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? "در حال بارگذاری..." : "اعمال جستجو"}
              </button>
            </div>
          </form>
        </div>

        <div className="panel-box">
          <div className="panel-box-header">
            <h3>فهرست اخبار دریافتی</h3>
          </div>

          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th style={{ width: "50px" }}>ردیف</th>
                  <th>عنوان خبر</th>
                  <th style={{ width: "120px" }}>دسته‌بندی</th>
                  <th style={{ width: "130px" }}>نویسنده</th>
                  <th style={{ width: "110px" }}>تاریخ انتشار</th>
                  <th style={{ width: "90px" }}>وضعیت</th>
                  <th style={{ width: "230px", textAlign: "center" }}>
                    عملیات
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="table-status-cell">
                      در حال دریافت اطلاعات از سرور...
                    </td>
                  </tr>
                ) : newsList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="table-status-cell muted">
                      هیچ خبری با معیارهای انتخابی یافت نشد.
                    </td>
                  </tr>
                ) : (
                  newsList.map((item, index) => {
                    const isBusy = actionLoadingId === item.id;
                    const isActive = getNewsIsActive(item);

                    return (
                      <tr key={item.id ?? index}>
                        <td className="text-center">
                          {(currentPage - 1) * pageSize + index + 1}
                        </td>

                        <td>
                          <div className="table-news-title">
                            <span>
                              {item.title ||
                                item.titleFa ||
                                item.titleEn ||
                                "بدون عنوان"}
                            </span>

                            <div className="table-badges">
                              {item.isFeatured && (
                                <span className="mini-badge featured">
                                  ویژه
                                </span>
                              )}

                              {item.isBreaking && (
                                <span className="mini-badge breaking">
                                  فوری
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="cat-chip">
                            {item.categories?.[0]?.category?.titleFa ||
                              item.categoryTitle ||
                              item.category?.title ||
                              item.category ||
                              "-"}
                          </span>
                        </td>

                        <td>{item.author || item.creator || "-"}</td>

                        <td dir="ltr" className="text-right">
                          {item.publishDate
                            ? item.publishDate.split("T")[0]
                            : "-"}
                        </td>

                        <td>
                          <span
                            className={`status-pill ${
                              isActive ? "published" : "draft"
                            }`}
                          >
                            {isActive ? "فعال" : "غیرفعال"}
                          </span>
                        </td>

                        <td>
                          {isActive && (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn-tbl btn-tbl-deactivate"
                                onClick={() => handleDeactivate(item)}
                                disabled={isBusy}
                                title="غیرفعال کردن خبر"
                              >
                                {isBusy
                                  ? "در حال ارسال..."
                                  : "غیرفعال‌سازی"}
                              </button>

                              {onSelectView && (
                                <button
                                  type="button"
                                  className="btn-tbl btn-tbl-view"
                                  onClick={() => onSelectView(item)}
                                  title="مشاهده"
                                >
                                  مشاهده
                                </button>
                              )}

                              {onSelectEdit && (
                                <button
                                  type="button"
                                  className="btn-tbl btn-tbl-edit"
                                  onClick={() => onSelectEdit(item)}
                                  title="ویرایش در فرم"
                                >
                                  ویرایش
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && totalCount > pageSize && (
            <div className="pagination-wrapper">
              <button
                type="button"
                className="page-btn"
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
              >
                صفحه قبلی
              </button>

              <span className="page-info">
                صفحه {currentPage} از {totalPages}
              </span>

              <button
                type="button"
                className="page-btn"
                disabled={currentPage >= totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                صفحه بعدی
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsList;
