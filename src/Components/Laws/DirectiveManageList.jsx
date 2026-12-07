import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { searchDirectives, deactivateDirective, getDirectiveById } from "../../services/LawsService";
import "./DirectiveManageList.css";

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
  const [results, setResults] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // وضعیت‌های مربوط به مودال جزئیات و مودال تایید ابطال
  const [selectedDirective, setSelectedDirective] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewLang, setPreviewLang] = useState("fa");

  const [deactivatingItem, setDeactivatingItem] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState("");

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  // فراخوانی سرویس جستجو
  const fetchDirectives = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {
        keyword: filters.query.trim() || undefined,
        number: filters.directiveNo.trim() || undefined,
        issuingAuthority: filters.issuingAuthority.trim() || undefined,
        province: filters.province || undefined,
        entityStatusId: filters.entityStatusId !== "" ? Number(filters.entityStatusId) : undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined,
      };

      const response = await searchDirectives(params);
      const items = response?.items || response?.data?.items || response?.data || response || [];
      const total = response?.totalCount || response?.data?.totalCount || items.length;

      setResults(Array.isArray(items) ? items : []);
      setTotalCount(total);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "خطا در دریافت لیست بخشنامه‌ها.");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDirectives();
  }, [fetchDirectives]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDirectives();
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
  };

  // باز کردن مودال مشاهده جزئیات
  const handleViewDetails = async (item) => {
    try {
      const detailed = await getDirectiveById(item.id || item.lawId);
      setSelectedDirective(detailed?.data || detailed || item);
      setIsPreviewOpen(true);
    } catch {
      // در صورت بروز خطا اطلاعات موجود در جدول باز شود
      setSelectedDirective(item);
      setIsPreviewOpen(true);
    }
  };

  // شروع فرایند غیرفعالسازی
  const handlePromptDeactivate = (item) => {
    setDeactivatingItem(item);
    setDeactivateReason("");
  };

  // تایید نهایی ابطال / غیرفعالسازی
  const handleConfirmDeactivate = async () => {
    if (!deactivatingItem) return;

    setIsDeactivating(true);
    try {
      const targetId = deactivatingItem.id || deactivatingItem.lawId;
      const payload = {
        lawId: targetId,
        deactivateAt: new Date().toISOString(),
        entityStatusId: 3, // ابطال / غیرفعال
        reason: deactivateReason.trim() || "ابطال توسط کاربر سامانه",
      };

      await deactivateDirective(payload);
      toast.success(`بخشنامه شماره «${deactivatingItem.number || deactivatingItem.directiveNo}» با موفقیت غیرفعال شد.`);

      // بروزرسانی وضعیت در استیت محلی جهت حفظ کش و سرعت
      setResults((prev) =>
        prev.map((row) =>
          (row.id || row.lawId) === targetId ? { ...row, entityStatusId: 3, deactivateAt: payload.deactivateAt } : row
        )
      );

      setDeactivatingItem(null);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "خطا در غیرفعالسازی بخشنامه.");
    } finally {
      setIsDeactivating(false);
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
              فیلتر، بازبینی مستندات، پیوست‌ها و ابطال/غیرفعالسازی بخشنامه‌های صادر شده
            </p>
          </div>
          <span className="directive-badge">مجموع نتایج: {totalCount}</span>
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
              {isLoading ? "در حال جستجو..." : "اعمال فیلتر و جستجو"}
            </button>
          </div>
        </form>

        {/* جدول نتایج */}
        <div className="results-wrapper">
          {isLoading ? (
            <div className="loading-state">در حال فراخوانی اطلاعات از سرور...</div>
          ) : results.length === 0 ? (
            <div className="empty-state">هیچ بخشنامه‌ای با مشخصات درخواستی یافت نشد.</div>
          ) : (
            <div className="table-responsive">
              <table className="directives-table">
                <thead>
                  <tr>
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
                  {results.map((item) => {
                    const st = STATUS_MAP[item.entityStatusId] || { label: "نامشخص", colorClass: "" };
                    const isRevoked = item.entityStatusId === 3;

                    return (
                      <tr key={item.id || item.lawId} className={isRevoked ? "row-revoked" : ""}>
                        <td dir="ltr" className="mono-text">{item.number || item.directiveNo || "---"}</td>
                        <td className="bold-text">{item.titleFa || item.titleEn}</td>
                        <td>{item.issuingAuthority || "---"}</td>
                        <td>{item.province || "سراسری"}</td>
                        <td dir="ltr">{item.significationDate || item.approvalDate || "---"}</td>
                        <td>
                          <span className={`status-pill ${st.colorClass}`}>{st.label}</span>
                        </td>
                        <td className="table-actions">
                          <button
                            type="button"
                            className="btn-action-view"
                            title="مشاهده کامل"
                            onClick={() => handleViewDetails(item)}
                          >
                            مشاهده
                          </button>
                          {!isRevoked ? (
                            <button
                              type="button"
                              className="btn-action-deactivate"
                              title="ابطال یا غیرفعالسازی"
                              onClick={() => handlePromptDeactivate(item)}
                            >
                              غیرفعالسازی
                            </button>
                          ) : (
                            <span className="deactivated-hint">غیرفعال است</span>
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

      {/* مودال مشاهده جزئیات */}
      {isPreviewOpen && selectedDirective && (
        <div className="modal-overlay" onClick={() => setIsPreviewOpen(false)}>
          <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="preview-modal-header">
              <h3>جزئیات بخشنامه</h3>
              <div className="preview-header-controls">
                <div className="lang-switcher">
                  <button
                    type="button"
                    className={`lang-btn ${previewLang === "fa" ? "active" : ""}`}
                    onClick={() => setPreviewLang("fa")}
                  >
                    فارسی
                  </button>
                  <button
                    type="button"
                    className={`lang-btn ${previewLang === "en" ? "active" : ""}`}
                    onClick={() => setPreviewLang("en")}
                  >
                    EN
                  </button>
                </div>
                <button type="button" className="btn-modal-close" onClick={() => setIsPreviewOpen(false)}>
                  ×
                </button>
              </div>
            </div>

            <div className="preview-modal-body">
              <div className="preview-meta-bar">
                <div className="preview-meta-item">
                  شماره: <span>{selectedDirective.number || selectedDirective.directiveNo || "---"}</span>
                </div>
                <div className="preview-meta-item">
                  مرجع صادرکننده: <span>{selectedDirective.issuingAuthority || "---"}</span>
                </div>
                <div className="preview-meta-item">
                  استان: <span>{selectedDirective.province || "سراسری"}</span>
                </div>
                <div className="preview-meta-item">
                  وضعیت:{" "}
                  <span>
                    {(STATUS_MAP[selectedDirective.entityStatusId] || {}).label || selectedDirective.entityStatusId}
                  </span>
                </div>
                <div className="preview-meta-item">
                  تاریخ تصویب: <span>{selectedDirective.approvalDate || "---"}</span>
                </div>
                <div className="preview-meta-item">
                  تاریخ ابلاغ: <span>{selectedDirective.significationDate || "---"}</span>
                </div>
              </div>

              {previewLang === "fa" ? (
                <>
                  <h2 className="preview-main-title">{selectedDirective.titleFa || "فاقد عنوان فارسی"}</h2>
                  {selectedDirective.summaryFa && (
                    <>
                      <div className="preview-section-title">خلاصه بخشنامه</div>
                      <div className="preview-summary-box">{selectedDirective.summaryFa}</div>
                    </>
                  )}
                  <div className="preview-section-title">متن مصوبه</div>
                  <div className="preview-body-content">
                    {selectedDirective.bodyFa || <span className="preview-empty-notice">متنی ثبت نشده است.</span>}
                  </div>
                </>
              ) : (
                <div dir="ltr" style={{ textAlign: "left" }}>
                  <h2 className="preview-main-title">{selectedDirective.titleEn || "No English Title"}</h2>
                  {selectedDirective.summaryEn && (
                    <>
                      <div className="preview-section-title">SUMMARY</div>
                      <div className="preview-summary-box ltr">{selectedDirective.summaryEn}</div>
                    </>
                  )}
                  <div className="preview-section-title">BODY</div>
                  <div className="preview-body-content">
                    {selectedDirective.bodyEn || <span className="preview-empty-notice">No body content.</span>}
                  </div>
                </div>
              )}

              {/* نمایش پیوست‌ها */}
              {selectedDirective.attachments && selectedDirective.attachments.length > 0 && (
                <>
                  <div className="preview-section-title">پیوست‌های بخشنامه</div>
                  <div className="preview-attachments-list">
                    {selectedDirective.attachments.map((att, idx) => (
                      <div key={att.fileId || att.id || idx} className="preview-attachment-card">
                        <div className="attachment-ext">{att.extension || "FILE"}</div>
                        <div className="attachment-info">
                          <div className="attachment-name">{att.titleFa || att.name || "فایل ضمیمه"}</div>
                          {att.url && (
                            <a href={att.url} target="_blank" rel="noreferrer" className="attachment-download-link">
                              دانلود فایل
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="preview-modal-footer">
              <button type="button" className="btn-submit" onClick={() => setIsPreviewOpen(false)}>
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال تایید غیرفعالسازی / ابطال */}
      {deactivatingItem && (
        <div className="modal-overlay" onClick={() => !isDeactivating && setDeactivatingItem(null)}>
          <div className="deactivate-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="deactivate-modal-header">
              <h3>تایید ابطال و غیرفعالسازی بخشنامه</h3>
            </div>
            <div className="deactivate-modal-body">
              <p>
                آیا از غیرفعالسازی بخشنامه با شماره{" "}
                <strong>«{deactivatingItem.number || deactivatingItem.directiveNo}»</strong> با عنوان:
              </p>
              <div className="highlighted-directive-name">{deactivatingItem.titleFa || deactivatingItem.titleEn}</div>
              <p className="danger-text">
                با اعمال این تغییر، وضعیت بخشنامه به حالت <strong>«ابطال / منسوخ شده»</strong> تغییر یافته و تاریخ
                غیرفعالسازی ثبت می‌گردد.
              </p>

              <div className="form-group" style={{ marginTop: "16px" }}>
                <label className="field-label">علت ابطال / شماره بخشنامه لغوکننده (اختیاری):</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="دلیل لغو یا ابطال را وارد کنید..."
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  disabled={isDeactivating}
                />
              </div>
            </div>
            <div className="deactivate-modal-footer">
              <button
                type="button"
                className="btn-clear"
                onClick={() => setDeactivatingItem(null)}
                disabled={isDeactivating}
              >
                انصراف
              </button>
              <button
                type="button"
                className="btn-danger-confirm"
                onClick={handleConfirmDeconfirm}
                disabled={isDeactivating}
              >
                {isDeactivating ? "در حال غیرفعالسازی..." : "تایید و ابطال بخشنامه"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DirectiveManageList;
