import React, { useEffect, useMemo, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import categoryService from "../../services/CategoryService";
import "./CategoryManager.css";
import "./CategoryDeactivation.css";

const PAGE_SIZE = 10;

// نرمال‌سازی کاراکترهای فارسی/عربی و ارقام برای جستجوی دقیق
function normalizeSearch(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[\s\u200c]+/g, " ")
    .trim();
}

// استخراج آرایه از انواع مختلف پاسخ سرور (آرایه مستقیم یا آبجکت دارای data/items/result)
function extractCategoriesArray(response) {
  if (Array.isArray(response)) return response;
  const candidates = [
    response?.data,
    response?.items,
    response?.categories,
    response?.result,
  ];
  return candidates.find(Array.isArray) ?? [];
}

// تسطیح ساختار درختی و استخراج مسیر والد
function flattenCategories(nodes, parentTitles = []) {
  if (!Array.isArray(nodes)) return [];
  return nodes.flatMap((node) => {
    const titleFa = node.titleFa || node.nameFa || "";
    const titleEn = node.titleEn || node.nameEn || "";
    const displayTitle = titleFa || titleEn || node.code || String(node.id);

    return [
      {
        id: node.id,
        titleFa,
        titleEn,
        displayTitle,
        code: node.code || "",
        isActive: node.isActive !== false,
        parentPath: parentTitles.length > 0 ? parentTitles.join(" ⬅ ") : "شاخه اصلی (Root)",
        searchableText: `${normalizeSearch(titleFa)} ${normalizeSearch(titleEn)} ${normalizeSearch(node.code)}`,
      },
      ...flattenCategories(node.children ?? [], [...parentTitles, displayTitle]),
    ];
  });
}

export default function CategoryDeactivation() {
  const [allCategories, setAllCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [actionPendingId, setActionPendingId] = useState(null);

  // واکشی لیست دسته‌بندی‌ها از API (بدون پارامتر طبق Swagger)
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await categoryService.getCategories();
      const rawList = extractCategoriesArray(response);
      const flatData = flattenCategories(rawList);

      setAllCategories(flatData);
    } catch (err) {
      console.error("خطا در فراخوانی دسته‌بندی‌ها:", err);
      toast.error("خطا در دریافت فهرست طبقه‌بندی‌ها از سرور.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // فیلتر کردن دسته‌بندی‌ها بر اساس عبارت جستجو شده
  const filteredCategories = useMemo(() => {
    const normalized = normalizeSearch(appliedSearch);
    if (!normalized) return allCategories;

    return allCategories.filter((item) =>
      item.searchableText.includes(normalized)
    );
  }, [allCategories, appliedSearch]);

  // محاسبه رکوردهای صفحه جاری (۱۰ تا ۱۰ تا)
  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE));
  const paginatedCategories = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredCategories.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredCategories, currentPage]);

  // اجرای جستجو
  const handleExecuteSearch = (e) => {
    if (e) e.preventDefault();
    setAppliedSearch(searchTerm);
    setCurrentPage(1); // رفتن به صفحه اول هنگام سرچ
  };

  // پاک کردن جستجو
  const handleClearSearch = () => {
    setSearchTerm("");
    setAppliedSearch("");
    setCurrentPage(1);
  };

  // ارسال درخواست غیرفعالسازی به سرور
  const performDeactivation = async (category) => {
    setActionPendingId(category.id);
    try {
      if (categoryService.deactivateCategory) {
        await categoryService.deactivateCategory(category.id);
      } else {
        await categoryService.updateCategory(category.id, {
          isActive: false,
          deactivateAt: new Date().toISOString(),
        });
      }

      // به‌روزرسانی لوکال وضعیت در استیت
      setAllCategories((prev) =>
        prev.map((item) =>
          String(item.id) === String(category.id) ? { ...item, isActive: false } : item
        )
      );

      toast.success(`طبقه‌بندی «${category.displayTitle}» با موفقیت غیرفعال شد.`);
    } catch (error) {
      console.error("خطا در غیرفعالسازی:", error);
      toast.error("خطا در اعمال وضعیت غیرفعال روی سرور.");
    } finally {
      setActionPendingId(null);
    }
  };

  // باز کردن مودال/تأییدیه خردلی جهت غیرفعال‌سازی
  const triggerDeactivationConfirm = (category) => {
    toast.info(
      ({ closeToast }) => (
        <div style={{ textAlign: "right", fontFamily: "inherit" }}>
          <div style={{ fontWeight: "bold", fontSize: "15px", marginBottom: "8px", color: "#92400e" }}>
            ⚠️ تأیید غیرفعال‌سازی طبقه‌بندی
          </div>
          <div style={{ fontSize: "13px", marginBottom: "14px", color: "#444", lineHeight: "1.6" }}>
            آیا از غیرفعال‌سازی ردیف <strong>«{category.displayTitle}»</strong> با کد{" "}
            <code>{category.code || "بدون کد"}</code> اطمینان دارید؟
          </div>
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => {
                closeToast();
                performDeactivation(category);
              }}
              style={{
                backgroundColor: "#d97706",
                color: "#fff",
                border: "none",
                padding: "6px 14px",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              بله، غیرفعال شود
            </button>
            <button
              type="button"
              onClick={closeToast}
              style={{
                backgroundColor: "#e5e7eb",
                color: "#374151",
                border: "none",
                padding: "6px 14px",
                borderRadius: "4px",
                cursor: "pointer",
              }}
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
        style: {
          backgroundColor: "#fffbeb",
          border: "2px solid #f59e0b",
          borderRadius: "8px",
          padding: "16px",
          marginTop: "80px",
        },
      }
    );
  };

  return (
    <div className="category-page" dir="rtl">
      <ToastContainer rtl />
      <div className="category-container">
        <div className="category-card">
          <div className="category-header">
            <h2 className="category-title">مدیریت و غیرفعال‌سازی طبقه‌بندی‌ها</h2>
            <div className="category-subtitle">
              نمایش ردیف‌ها به صورت ۱۰تایی همراه با امکان فیلتر بر اساس عنوان و کد
            </div>
          </div>

          {/* نوار جستجو */}
          <form className="search-toolbar-form" onSubmit={handleExecuteSearch}>
            <div className="search-input-wrapper">
              <input
                type="text"
                className="form-input search-input"
                placeholder="عنوان طبقه‌بندی یا کد شناسایی (مثال: قطعات یا IMP-IND-01)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="btn-clear-input"
                  title="پاک‌کردن متن"
                  onClick={() => setSearchTerm("")}
                >
                  ✕
                </button>
              )}
            </div>

            <button type="submit" className="btn-primary search-action-btn" disabled={loading}>
              🔍 جستجو
            </button>

            {appliedSearch && (
              <button
                type="button"
                className="btn-cancel reset-action-btn"
                onClick={handleClearSearch}
              >
                نمایش همه ({allCategories.length})
              </button>
            )}
          </form>

          {/* جدول اطلاعات */}
          <div className="search-results-container">
            {loading ? (
              <div className="empty-state">در حال فراخوانی داده‌ها از سرور...</div>
            ) : paginatedCategories.length === 0 ? (
              <div className="empty-state">
                {appliedSearch
                  ? `موردی با عنوان یا کد شناسایی «${appliedSearch}» پیدا نشد.`
                  : "هیچ طبقه‌بندی‌ای یافت نشد."}
              </div>
            ) : (
              <>
                <div className="table-responsive">
                  <table className="deact-table">
                    <thead>
                      <tr>
                        <th style={{ width: "50%" }}>عنوان طبقه‌بندی</th>
                        <th style={{ width: "25%" }}>کد شناسایی</th>
                        <th style={{ width: "25%", textAlign: "center" }}>عملیات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedCategories.map((cat) => {
                        const isRowLoading = actionPendingId === cat.id;

                        return (
                          <tr key={cat.id} className={!cat.isActive ? "row-inactive" : ""}>
                            <td>
                              <div className="table-title-fa">{cat.titleFa || "—"}</div>
                              {cat.titleEn && (
                                <div className="table-title-en" dir="ltr">
                                  {cat.titleEn}
                                </div>
                              )}
                            </td>
                            <td>
                              <span className="code-badge" dir="ltr">
                                {cat.code || "بدون کد"}
                              </span>
                            </td>
                            <td style={{ textAlign: "center" }}>
                              {cat.isActive ? (
                                <button
                                  type="button"
                                  className="btn-deactivate-action"
                                  disabled={isRowLoading}
                                  onClick={() => triggerDeactivationConfirm(cat)}
                                >
                                  {isRowLoading ? "در حال ثبت..." : "⛔ غیرفعال‌سازی"}
                                </button>
                              ) : (
                                <span className="deactivated-label">غیرفعال شده</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* پیجینیشن ۱۰ تایی */}
                {totalPages > 1 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "16px",
                      padding: "8px 0",
                    }}
                  >
                    <span style={{ fontSize: "13px", color: "#6b7280" }}>
                      نمایش صفحه {currentPage} از {totalPages} (کل ردیف‌ها: {filteredCategories.length})
                    </span>

                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn-cancel"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        style={{ padding: "4px 10px", fontSize: "12px" }}
                      >
                        قبلی
                      </button>

                      {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                        .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                        .map((p, idx, arr) => {
                          const prev = arr[idx - 1];
                          return (
                            <React.Fragment key={p}>
                              {prev && p - prev > 1 && <span style={{ padding: "4px" }}>...</span>}
                              <button
                                type="button"
                                onClick={() => setCurrentPage(p)}
                                style={{
                                  padding: "4px 10px",
                                  fontSize: "12px",
                                  borderRadius: "4px",
                                  border: "1px solid #d1d5db",
                                  backgroundColor: currentPage === p ? "#2563eb" : "#fff",
                                  color: currentPage === p ? "#fff" : "#374151",
                                  cursor: "pointer",
                                  fontWeight: currentPage === p ? "bold" : "normal",
                                }}
                              >
                                {p}
                              </button>
                            </React.Fragment>
                          );
                        })}

                      <button
                        type="button"
                        className="btn-cancel"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        style={{ padding: "4px 10px", fontSize: "12px" }}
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
    </div>
  );
}
