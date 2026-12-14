// src/components/NewsList/NewsList.jsx
import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { getNews, deactivateNews } from "../../services/getNewsService";
import "./NewsList.css";

const NewsList = ({ onSelectEdit, onSelectView }) => {
  // فیلترها
  const [filters, setFilters] = useState({
    title: "",
    author: "",
    publishDate: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({
    title: "",
    author: "",
    publishDate: "",
  });

  // وضعیت داده‌ها
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  // لودینگ ردیف در حال غیرفعال‌سازی
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // صفحه‌بندی
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // واکشی لیست اخبار از سرور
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
        } else if (response?.items && Array.isArray(response.items)) {
          rawItems = response.items;
          total = response.totalCount || response.total || response.items.length;
        } else if (response?.data && Array.isArray(response.data)) {
          rawItems = response.data;
          total = response.totalCount || response.total || response.data.length;
        } else if (response?.result && Array.isArray(response.result)) {
          rawItems = response.result;
          total = response.totalCount || response.total || response.result.length;
        }

        let filteredItems = rawItems;

        if (activeFilters.author.trim()) {
          const authorQuery = activeFilters.author.trim().toLowerCase();
          filteredItems = filteredItems.filter((item) =>
            (item.author || item.creator || "")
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
        setTotalCount(
          activeFilters.author.trim() || activeFilters.publishDate
            ? filteredItems.length
            : total
        );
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
    [appliedFilters, pageSize]
  );

  useEffect(() => {
    fetchNewsList(1, { title: "", author: "", publishDate: "" });
  }, [fetchNewsList]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    setAppliedFilters(filters);
    fetchNewsList(1, filters);
  };

  const handleResetFilters = () => {
    const resetValues = {
      title: "",
      author: "",
      publishDate: "",
    };
    setFilters(resetValues);
    setAppliedFilters(resetValues);
    setCurrentPage(1);
    fetchNewsList(1, resetValues);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    fetchNewsList(newPage, appliedFilters);
  };

  // عملیات مستقیم غیرفعال‌سازی با فراخوانی API
  const handleDeactivate = async (newsItem) => {
    setActionLoadingId(newsItem.id);

    try {
      await deactivateNews(newsItem.id);

      // به‌روزرسانی ردیف در جدول پس از پاسخ موفق سرور
      setNewsList((prevList) =>
        prevList.map((item) => {
          if (item.id === newsItem.id) {
            return {
              ...item,
              isActive: false,
              entityStatusId: 1,
              status: 1,
            };
          }
          return item;
        })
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

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div className="news-list-page" dir="rtl">
      <div className="news-list-container">
        {/* هدر */}
        <header className="news-list-header">
          <div>
            <h1 className="page-title">مدیریت و جستجوی اخبار</h1>
            <p className="page-subtitle">
              فیلتر چندگانه بر حسب عنوان، نام نویسنده و تاریخ انتشار
            </p>
          </div>
          <div className="header-badge">تعداد کل: {totalCount} مورد</div>
        </header>

        {/* فیلترها */}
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
                <label className="form-label">عنوان خبر</label>
                <input
                  type="text"
                  name="title"
                  className="form-input"
                  placeholder="جستجو در متن یا عنوان..."
                  value={filters.title}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">نویسنده</label>
                <input
                  type="text"
                  name="author"
                  className="form-input"
                  placeholder="نام نویسنده..."
                  value={filters.author}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">تاریخ انتشار</label>
                <input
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

        {/* جدول اخبار */}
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
                  <th style={{ width: "230px", textAlign: "center" }}>عملیات</th>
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
                    const isActive =
                      item.isActive === true ||
                      item.entityStatusId === 2 ||
                      item.status === 2;

                    return (
                      <tr key={item.id || index}>
                        <td className="text-center">
                          {(currentPage - 1) * pageSize + index + 1}
                        </td>
                        <td>
                          <div className="table-news-title">
                            <span>
                              {item.title || item.titleFa || item.titleEn || "بدون عنوان"}
                            </span>
                            <div className="table-badges">
                              {item.isFeatured && (
                                <span className="mini-badge featured">ویژه</span>
                              )}
                              {item.isBreaking && (
                                <span className="mini-badge breaking">فوری</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="cat-chip">
                            {item.categoryTitle || item.category?.title || item.category || "-"}
                          </span>
                        </td>
                        <td>{item.author || item.creator || "-"}</td>
                        <td dir="ltr" className="text-right">
                          {item.publishDate ? item.publishDate.split("T")[0] : "-"}
                        </td>
                        <td>
                          {isActive ? (
                            <span className="status-pill published">فعال</span>
                          ) : (
                            <span className="status-pill draft">غیرفعال</span>
                          )}
                        </td>
                        <td>
                          <div className="table-actions">
                            {/* دکمه اختصاصی غیرفعال‌سازی متصل به API */}
                            <button
                              type="button"
                              className="btn-tbl btn-tbl-deactivate"
                              onClick={() => handleDeactivate(item)}
                              disabled={isBusy}
                              title="غیرفعال کردن خبر"
                            >
                              {isBusy ? "در حال ارسال..." : "غیرفعال‌سازی"}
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
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* صفحه‌بندی */}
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
