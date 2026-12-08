import React, { useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import categoryService from "../../services/CategoryService";
import "./CategoryManager.css";
import "./CategoryDeactivation.css";

const MODULE_ID = 13;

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

// تسطیح ساختار درختی و استخراج مسیر والد
function flattenCategories(nodes, parentTitles = []) {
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
        isActive: node.isActive !== false, // پیش‌فرض فعال در صورت عدم وجود
        parentPath: parentTitles.length > 0 ? parentTitles.join(" ⬅ ") : "شاخه اصلی (Root)",
        searchableText: `${normalizeSearch(titleFa)} ${normalizeSearch(titleEn)} ${normalizeSearch(node.code)}`,
      },
      ...flattenCategories(node.children ?? [], [...parentTitles, displayTitle]),
    ];
  });
}

export default function CategoryDeactivation() {
  const [allCategories, setAllCategories] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const [loading, setLoading] = useState(true);
  const [actionPendingId, setActionPendingId] = useState(null);

  // واکشی اولیه دسته‌بندی‌ها از سرور
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await categoryService.getCategories({ moduleId: MODULE_ID });
      const flatData = flattenCategories(response || []);
      setAllCategories(flatData);
      setSearchResults(flatData);
      setHasSearched(false);
      setSearchTerm("");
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

  // اکشن اجرای جستجو با دکمه یا کلید اینتر
  const handleExecuteSearch = (e) => {
    if (e) e.preventDefault();

    const normalizedTerm = normalizeSearch(searchTerm);

    if (!normalizedTerm) {
      // اگر کادر خالی بود کل داده‌ها نمایش داده شوند
      setSearchResults(allCategories);
      setHasSearched(false);
      return;
    }

    const filtered = allCategories.filter((item) =>
      item.searchableText.includes(normalizedTerm)
    );

    setSearchResults(filtered);
    setHasSearched(true);
  };

  // ریست کردن فیلتر جستجو
  const handleClearSearch = () => {
    setSearchTerm("");
    setSearchResults(allCategories);
    setHasSearched(false);
  };

  // متد ارسال درخواست غیرفعالسازی به سرور
  const performDeactivation = async (category) => {
    setActionPendingId(category.id);
    try {
      // ارسال متد آپدیت/غیرفعالسازی
      if (categoryService.deactivateCategory) {
        await categoryService.deactivateCategory(category.id);
      } else {
        // فال‌بک در صورت استفاده از متد به‌روزرسانی کلی
        await categoryService.updateCategory(category.id, {
          isActive: false,
          deactivateAt: new Date().toISOString(),
        });
      }

      // به‌روزرسانی لوکال وضعیت در حافظه کامپوننت
      const updateList = (list) =>
        list.map((item) =>
          item.id === category.id ? { ...item, isActive: false } : item
        );

      setAllCategories((prev) => updateList(prev));
      setSearchResults((prev) => updateList(prev));

      toast.success(`طبقه‌بندی «${category.displayTitle}» با موفقیت غیرفعال شد.`);
    } catch (error) {
      console.error("خطا در غیرفعالسازی:", error);
      toast.error("خطا در اعمال وضعیت غیرفعال روی سرور.");
    } finally {
      setActionPendingId(null);
    }
  };

  // نمایش پیام تایید سفارشی با تم خردلی مشابه کامپوننت پایه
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
            <h2 className="category-title">جست‌وجو و غیرفعال‌سازی طبقه‌بندی</h2>
            <div className="category-subtitle">
              جستجو بر اساس عنوان فارسی، انگلیسی و کد شناسایی همراه با امکان اعمال تغییر وضعیت
            </div>
          </div>

          {/* نوار فرم جستجو همراه با دکمه اختصاصی */}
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

            {hasSearched && (
              <button
                type="button"
                className="btn-cancel reset-action-btn"
                onClick={handleClearSearch}
              >
                نمایش همه ({allCategories.length})
              </button>
            )}
          </form>

          {/* وضعیت بارگذاری یا نتایج جدول */}
          <div className="search-results-container">
            {loading ? (
              <div className="empty-state">در حال فراخوانی داده‌ها از سرور...</div>
            ) : searchResults.length === 0 ? (
              <div className="empty-state">
                {hasSearched
                  ? `موردی با عنوان یا کد شناسایی «${searchTerm}» پیدا نشد.`
                  : "هیچ رکوردی برای نمایش وجود ندارد."}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="deact-table">
                  <thead>
                    <tr>
                      <th style={{ width: "30%" }}>عنوان طبقه‌بندی</th>
                      <th style={{ width: "20%" }}>کد شناسایی</th>
                      <th style={{ width: "25%" }}>مسیر شاخه (والد)</th>
                      <th style={{ width: "10%", textAlign: "center" }}>وضعیت</th>
                      <th style={{ width: "15%", textAlign: "center" }}>عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((cat) => {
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
                          <td className="table-path-cell" title={cat.parentPath}>
                            {cat.parentPath}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <span
                              className={`status-pill ${
                                cat.isActive ? "status-active" : "status-inactive"
                              }`}
                            >
                              {cat.isActive ? "فعال" : "غیرفعال"}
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
