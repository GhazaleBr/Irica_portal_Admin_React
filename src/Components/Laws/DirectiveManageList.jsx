import React, { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import { searchDirectives, deactivateDirective } from "../../services/LawsService";
import "./DirectiveManageList.css";

const PAGE_SIZE = 10;

// لیست استان‌های ایران هماهنگ با فرم ثبت
const IRAN_PROVINCES = [
  { nameFa: "آذربایجان شرقی", nameEn: "East Azerbaijan" },
  { nameFa: "آذربایجان غربی", nameEn: "West Azerbaijan" },
  { nameFa: "اردبیل", nameEn: "Ardabil" },
  { nameFa: "اصفهان", nameEn: "Isfahan" },
  { nameFa: "البرز", nameEn: "Alborz" },
  { nameFa: "ایلام", nameEn: "Ilam" },
  { nameFa: "بوشهر", nameEn: "Bushehr" },
  { nameFa: "تهران", nameEn: "Tehran" },
  { nameFa: "چهارمحال و بختیاری", nameEn: "Chaharmahal and Bakhtiari" },
  { nameFa: "خراسان جنوبی", nameEn: "South Khorasan" },
  { nameFa: "خراسان رضوی", nameEn: "Razavi Khorasan" },
  { nameFa: "خراسان شمالی", nameEn: "North Khorasan" },
  { nameFa: "خوزستان", nameEn: "Khuzestan" },
  { nameFa: "زنجان", nameEn: "Zanjan" },
  { nameFa: "سمنان", nameEn: "Semnan" },
  { nameFa: "سیستان و بلوچستان", nameEn: "Sistan and Baluchestan" },
  { nameFa: "فارس", nameEn: "Fars" },
  { nameFa: "قزوین", nameEn: "Qazvin" },
  { nameFa: "قم", nameEn: "Qom" },
  { nameFa: "کردستان", nameEn: "Kurdistan" },
  { nameFa: "کرمان", nameEn: "Kerman" },
  { nameFa: "کرمانشاه", nameEn: "Kermanshah" },
  { nameFa: "کهگیلویه و بویراحمد", nameEn: "Kohgiluyeh and Boyer-Ahmad" },
  { nameFa: "گلستان", nameEn: "Golestan" },
  { nameFa: "گیلان", nameEn: "Gilan" },
  { nameFa: "لرستان", nameEn: "Lorestan" },
  { nameFa: "مازندران", nameEn: "Mazandaran" },
  { nameFa: "مرکزی", nameEn: "Markazi" },
  { nameFa: "هرمزگان", nameEn: "Hormozgan" },
  { nameFa: "همدان", nameEn: "Hamedan" },
  { nameFa: "یزد", nameEn: "Yazd" }
];

const STATUS_MAP = {
  1: { label: "فعال / لازم‌الاجرا", colorClass: "badge-status-active" },
  2: { label: "منقضی شده", colorClass: "badge-status-expired" },
  3: { label: "ابطال / غیرفعال شده", colorClass: "badge-status-revoked" },
  0: { label: "پیش‌نویس", colorClass: "badge-status-draft" },
};

const initialFilters = {
  query: "",
  directiveNo: "",
  issuingAuthority: "",
  province: "",
  entityStatusId: "",
  fromDate: "",
  toDate: "",
};

const DirectiveManageList = () => {
  const [filters, setFilters] = useState(initialFilters);
  const [allDirectives, setAllDirectives] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState(null);

  // استیت شماره صفحه فعال (شروع از ۱)
  const [currentPage, setCurrentPage] = useState(1);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setCurrentPage(1); // با تغییر هر فیلتر، کاربر به صفحه اول هدایت می‌شود
  };

  // دریافت لیست بخشنامه‌ها از سرور
  const fetchDirectives = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await searchDirectives();
      const items = Array.isArray(response)
        ? response
        : response?.items || response?.data || [];

      setAllDirectives(items);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "خطا در دریافت لیست بخشنامه‌ها.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDirectives();
  }, [fetchDirectives]);

  // غیرفعال‌سازی با تاییدیه مرورگر
  const handleDeactivate = async (item) => {
    const directiveId = item?.id || item?.lawId;
    if (!directiveId) return;

    const directiveNumber = item.number || item.directiveNo || item.directiveNumber || directiveId;
    const isConfirmed = window.confirm(
      `آیا از غیرفعال‌سازی بخشنامه شماره «${directiveNumber}» اطمینان دارید؟`
    );

    if (!isConfirmed) return;

    try {
      setDeactivatingId(directiveId);

      await deactivateDirective(directiveId);

      toast.success("بخشنامه با موفقیت غیرفعال شد.");

      setAllDirectives((prevList) =>
        prevList.map((dir) => {
          const currentId = dir?.id || dir?.lawId;
          if (currentId === directiveId) {
            return {
              ...dir,
              entityStatusId: 3,
              deactivateAt: new Date().toISOString(),
            };
          }
          return dir;
        })
      );
    } catch (error) {
      const errorMsg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "خطا در غیرفعال‌سازی بخشنامه. لطفاً دوباره تلاش کنید.";
      toast.error(errorMsg);
    } finally {
      setDeactivatingId(null);
    }
  };

  // فیلتر کردن کل نتایج در کلاینت
  const filteredResults = useMemo(() => {
    return allDirectives.filter((item) => {
      if (filters.query.trim()) {
        const q = filters.query.trim().toLowerCase();
        const inTitleFa = item.titleFa?.toLowerCase().includes(q);
        const inTitleEn = item.titleEn?.toLowerCase().includes(q);
        const inKeywordsFa = item.keyWordsFa?.toLowerCase().includes(q);
        const inKeywordsEn = item.keyWordsEn?.toLowerCase().includes(q);
        const inBodyFa = item.bodyFa?.toLowerCase().includes(q);
        if (!inTitleFa && !inTitleEn && !inKeywordsFa && !inKeywordsEn && !inBodyFa) {
          return false;
        }
      }

      if (filters.directiveNo.trim()) {
        const targetNo = filters.directiveNo.trim().toLowerCase();
        const itemNo = (item.number || item.directiveNo || "").toLowerCase();
        if (!itemNo.includes(targetNo)) return false;
      }

      if (filters.issuingAuthority.trim()) {
        const targetAuth = filters.issuingAuthority.trim().toLowerCase();
        const itemAuth = (item.issuingAuthority || "").toLowerCase();
        if (!itemAuth.includes(targetAuth)) return false;
      }

      if (filters.province) {
        const provFa = item.province?.nameFa || item.province;
        if (provFa !== filters.province) return false;
      }

      if (filters.entityStatusId !== "") {
        if (Number(item.entityStatusId) !== Number(filters.entityStatusId)) {
          return false;
        }
      }

      const itemDate = item.significationDate || item.approvalDate;
      if (filters.fromDate && itemDate && itemDate < filters.fromDate) {
        return false;
      }
      if (filters.toDate && itemDate && itemDate > filters.toDate) {
        return false;
      }

      return true;
    });
  }, [allDirectives, filters]);

  // محاسبه تعداد کل صفحات
  const totalPages = Math.ceil(filteredResults.length / PAGE_SIZE) || 1;

  // برش داده‌ها متناسب با صفحه جاری (۱۰ تایی)
  const paginatedResults = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredResults.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredResults, currentPage]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchDirectives();
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 300, behavior: "smooth" });
    }
  };

  return (
    <div className="directive-page">
      <div className="directive-card">
        {/* هدر کامپوننت */}
        <div className="directive-header">
          <div>
            <h1 className="directive-title">جستجو و مدیریت وضعیت بخشنامه‌ها</h1>
            <p className="directive-subtitle">
              فیلتر، بازبینی و ابطال/غیرفعالسازی بخشنامه‌های صادر شده
            </p>
          </div>
          <span className="directive-badge">مجموع نتایج: {filteredResults.length}</span>
        </div>

        {/* فرم فیلترها و جستجو */}
        <form className="directive-form" onSubmit={handleSearchSubmit}>
          <div className="form-row-2">
            <div className="form-group">
              <label className="field-label">متن جستجو (عنوان یا کلمات کلیدی)</label>
              <input
                type="text"
                className="form-input"
                placeholder="عنوان، واژگان کلیدی یا متن..."
                value={filters.query}
                onChange={(e) => handleFilterChange("query", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="field-label">شماره بخشنامه</label>
              <input
                type="text"
                dir="ltr"
                className="form-input"
                placeholder="مثال: 1403/123456"
                value={filters.directiveNo}
                onChange={(e) => handleFilterChange("directiveNo", e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="field-label">مرجع صادرکننده</label>
              <input
                type="text"
                className="form-input"
                placeholder="گمرک، وزارت صمت و..."
                value={filters.issuingAuthority}
                onChange={(e) => handleFilterChange("issuingAuthority", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="field-label">استان مربوطه</label>
              <select
                className="form-input"
                value={filters.province}
                onChange={(e) => handleFilterChange("province", e.target.value)}
              >
                <option value="">-- تمامی استان‌ها (سراسری) --</option>
                {IRAN_PROVINCES.map((prov) => (
                  <option key={prov.nameFa} value={prov.nameFa}>
                    {prov.nameFa}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="field-label">وضعیت بخشنامه</label>
              <select
                className="form-input"
                value={filters.entityStatusId}
                onChange={(e) => handleFilterChange("entityStatusId", e.target.value)}
              >
                <option value="">-- همه وضعیت‌ها --</option>
                <option value="1">فعال / لازم‌الاجرا</option>
                <option value="2">منقضی شده</option>
                <option value="3">ابطال / غیرفعال شده</option>
                <option value="0">پیش‌نویس</option>
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="field-label">از تاریخ ابلاغ / تصویب</label>
              <input
                type="date"
                className="form-input"
                value={filters.fromDate}
                onChange={(e) => handleFilterChange("fromDate", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="field-label">تا تاریخ</label>
              <input
                type="date"
                className="form-input"
                value={filters.toDate}
                onChange={(e) => handleFilterChange("toDate", e.target.value)}
              />
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: "12px" }}>
            <button type="button" className="btn-clear" onClick={handleResetFilters} disabled={isLoading}>
              پاک کردن فیلترها
            </button>
            <button type="submit" className="btn-submit" disabled={isLoading}>
              {isLoading ? "در حال دریافت..." : "اعمال فیلتر و جستجو"}
            </button>
          </div>
        </form>

        {/* جدول نتایج */}
        <div className="results-wrapper">
          {isLoading ? (
            <div className="loading-state">در حال فراخوانی اطلاعات از سرور...</div>
          ) : paginatedResults.length === 0 ? (
            <div className="empty-state">هیچ بخشنامه‌ای با مشخصات درخواستی یافت نشد.</div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="directives-table">
                  <thead>
                    <tr>
                      <th style={{ width: "50px", textAlign: "center" }}>ردیف</th>
                      <th>شماره</th>
                      <th>عنوان بخشنامه</th>
                      <th>مرجع صادرکننده</th>
                      <th>استان</th>
                      <th>تاریخ ابلاغ</th>
                      <th>وضعیت</th>
                      <th style={{ textAlign: "center" }}>عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedResults.map((item, index) => {
                      const rowId = item.id || item.lawId || index;
                      const rowIndex = (currentPage - 1) * PAGE_SIZE + index + 1;
                      const isRowBusy = deactivatingId === (item.id || item.lawId);
                      const st = STATUS_MAP[item.entityStatusId] || {
                        label: item.entityStatus?.titleFa || "نامشخص",
                        colorClass: "",
                      };
                      const isActive = Number(item.entityStatusId) === 1 && !item.deactivateAt;
                      const isRevoked = Number(item.entityStatusId) === 3 || !!item.deactivateAt;
                      const provinceTitle = item.province?.nameFa || item.province || "سراسری";

                      return (
                        <tr key={rowId} className={isRevoked ? "row-revoked" : ""}>
                          <td style={{ textAlign: "center" }} className="mono-text">
                            {rowIndex}
                          </td>
                          <td dir="ltr" className="mono-text">
                            {item.number || "---"}
                          </td>
                          <td className="bold-text">{item.titleFa || item.titleEn || "بدون عنوان"}</td>
                          <td>{item.issuingAuthority || "---"}</td>
                          <td>{provinceTitle}</td>
                          <td dir="ltr">{item.significationDate || item.approvalDate || "---"}</td>
                          <td>
                            <span className={`status-pill ${st.colorClass}`}>{st.label}</span>
                          </td>
                          <td className="table-actions" style={{ textAlign: "center" }}>
                            {isActive ? (
                              <button
                                type="button"
                                className="btn-action-deactivate"
                                title="ابطال یا غیرفعالسازی"
                                disabled={isRowBusy}
                                onClick={() => handleDeactivate(item)}
                              >
                                {isRowBusy ? "در حال غیرفعال‌سازی..." : "غیرفعالسازی"}
                              </button>
                            ) : (
                              <span className="deactivated-hint">
                                {isRevoked ? "غیرفعال شده" : "غیرقابل ابطال"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* بخش صفحه‌بندی (Pagination) */}
              {totalPages > 1 && (
                <div className="pagination-bar">
                  <div className="pagination-info">
                    نمایش ردیف {(currentPage - 1) * PAGE_SIZE + 1} تا{" "}
                    {Math.min(currentPage * PAGE_SIZE, filteredResults.length)} از مجموع{" "}
                    {filteredResults.length} بخشنامه
                  </div>

                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="pagination-btn"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      قبلی
                    </button>

                    <div className="pagination-pages">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          className={`pagination-page-btn ${pageNum === currentPage ? "active" : ""}`}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="pagination-btn"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      بعدی
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DirectiveManageList;
