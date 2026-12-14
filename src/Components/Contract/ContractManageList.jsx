import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { contractService } from "../../services/ContractService";
import "./ContractAddForm.css";
import "./ContractManageList.css";

const CONTRACT_STATUSES = [
  { id: 1, label: "پیش‌نویس" },
  { id: 2, label: "جاری / فعال" },
  { id: 3, label: "در حال بررسی" },
  { id: 4, label: "خاتمه‌یافته" },
  { id: 5, label: "فسخ‌شده" },
];

const EMPTY_FILTERS = {
  title: "",
  companyName: "",
  trackingCode: "",
  contractStatusId: "",
  fromDate: "",
  toDate: "",
};

const PAGE_SIZE = 10;

const getContractId = (item) => item.contractId ?? item.id;

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.title ||
  error?.message ||
  fallback;

const normalizeResults = (response) => {
  const body = response?.data?.data ?? response?.data ?? response;
  const items = Array.isArray(body)
    ? body
    : body?.items ?? body?.results ?? [];

  if (!Array.isArray(items)) {
    throw new Error("ساختار پاسخ دریافتی قراردادها نامعتبر است.");
  }

  return items;
};

const ContractManageList = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [allContracts, setAllContracts] = useState([]);
  const [filteredContracts, setFilteredContracts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedContract, setSelectedContract] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [deactivatedIds, setDeactivatedIds] = useState(() => new Set());

  const searchRequestId = useRef(0);

  // ۱. واکشی لیست کامل قراردادها از API
  const fetchAllContracts = async () => {
    const requestId = ++searchRequestId.current;
    setIsLoading(true);

    try {
      if (typeof contractService.getContracts !== "function") {
        throw new Error("متد getContracts در ContractService تعریف نشده است.");
      }

      const response = await contractService.getContracts();
      if (requestId !== searchRequestId.current) return;

      const items = normalizeResults(response);
      setAllContracts(items);
      setFilteredContracts(items);
      setCurrentPage(1);
    } catch (error) {
      if (requestId !== searchRequestId.current) return;
      setAllContracts([]);
      setFilteredContracts([]);
      toast.error(getErrorMessage(error, "دریافت فهرست قراردادها انجام نشد."));
    } finally {
      if (requestId === searchRequestId.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchAllContracts();
  }, []);

  const updateFilter = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  // ۲. فیلتر سمت کلاینت (حالت سوم)
  const handleSearch = (event) => {
    event.preventDefault();

    if (filters.fromDate && filters.toDate && filters.toDate < filters.fromDate) {
      toast.warn("تاریخ پایان بازه نمی‌تواند قبل از تاریخ شروع باشد.");
      return;
    }

    const titleQuery = filters.title.trim().toLowerCase();
    const companyQuery = filters.companyName.trim().toLowerCase();
    const trackingQuery = filters.trackingCode.trim().toLowerCase();
    const statusQuery = filters.contractStatusId
      ? Number(filters.contractStatusId)
      : null;

    const filtered = allContracts.filter((item) => {
      const title = (
        item.titleFa ||
        item.titleEn ||
        item.title ||
        item.contractTitle ||
        ""
      ).toLowerCase();

      const company = (
        item.companyNameFa ||
        item.companyFa ||
        item.companyNameEn ||
        item.companyName ||
        item.partyName ||
        ""
      ).toLowerCase();

      const code = String(
        item.trackingCode ||
        item.code ||
        item.contractCode ||
        item.trackingNumber ||
        ""
      ).toLowerCase();

      const statusId = Number(
        item.contractStatusId ?? item.statusId ?? item.status
      );

      const startDate = item.startDate || item.fromDate || "";
      const endDate = item.endDate || item.toDate || "";

      if (titleQuery && !title.includes(titleQuery)) return false;
      if (companyQuery && !company.includes(companyQuery)) return false;
      if (trackingQuery && !code.includes(trackingQuery)) return false;
      if (statusQuery !== null && statusId !== statusQuery) return false;
      if (filters.fromDate && startDate && startDate < filters.fromDate) return false;
      if (filters.toDate && endDate && endDate > filters.toDate) return false;

      return true;
    });

    setFilteredContracts(filtered);
    setCurrentPage(1);
  };

  // ۳. پاک‌سازی فرم جستجو
  const handleClear = () => {
    setFilters(EMPTY_FILTERS);
    setFilteredContracts(allContracts);
    setCurrentPage(1);
  };

  // ۴. غیرفعال‌سازی از طریق POST /api/admin/contracts/{id}/deactivate
  const handleDeactivate = async () => {
    if (!selectedContract || isDeactivating) return;

    const contractId = getContractId(selectedContract);
    if (contractId == null) {
      toast.error("شناسه قرارداد در داده‌های دریافتی موجود نیست.");
      return;
    }

    setIsDeactivating(true);

    try {
      if (typeof contractService.deactivateContract !== "function") {
        throw new Error("متد deactivateContract در ContractService تعریف نشده است.");
      }

      // فراخوانی متد فقط با شناسه قرارداد بدون بدنه
      await contractService.deactivateContract(contractId);

      setDeactivatedIds((prev) => new Set(prev).add(String(contractId)));
      setSelectedContract(null);
      toast.success("قرارداد با موفقیت غیرفعال شد.");

      // تازه‌سازی لیست از سرور
      await fetchAllContracts();
    } catch (error) {
      toast.error(getErrorMessage(error, "غیرفعالسازی قرارداد انجام نشد."));
    } finally {
      setIsDeactivating(false);
    }
  };

  // ۵. محاسبات صفحه‌بندی
  const totalItems = filteredContracts.length;
  const totalPages = Math.ceil(totalItems / PAGE_SIZE) || 1;

  const currentTableData = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredContracts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredContracts, currentPage]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="contract-page contract-manage" dir="rtl">
      <div className="contract-card">
        <header className="contract-header">
          <div>
            <h1 className="contract-title">جستجو و مدیریت قراردادها</h1>
            <p className="contract-subtitle">
              فیلترهای موردنظر را وارد و لیست قراردادها را بررسی نمایید.
            </p>
          </div>
          <span className="contract-badge">امور قراردادها</span>
        </header>

        {/* فرم جستجو */}
        <form className="contract-form" onSubmit={handleSearch}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="field-label" htmlFor="contract-search-title">
                موضوع قرارداد
              </label>
              <input
                id="contract-search-title"
                className="form-input"
                value={filters.title}
                onChange={(event) => updateFilter("title", event.target.value)}
                placeholder="عنوان قرارداد"
              />
            </div>

            <div className="form-group">
              <label className="field-label" htmlFor="contract-search-company">
                طرف قرارداد
              </label>
              <input
                id="contract-search-company"
                className="form-input"
                value={filters.companyName}
                onChange={(event) =>
                  updateFilter("companyName", event.target.value)
                }
                placeholder="نام شرکت طرف قرارداد"
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="field-label" htmlFor="contract-search-code">
                کد پیگیری
              </label>
              <input
                id="contract-search-code"
                className="form-input"
                dir="ltr"
                value={filters.trackingCode}
                onChange={(event) =>
                  updateFilter("trackingCode", event.target.value)
                }
              />
            </div>

            <div className="form-group">
              <label className="field-label" htmlFor="contract-search-status">
                وضعیت قرارداد
              </label>
              <select
                id="contract-search-status"
                className="form-select"
                value={filters.contractStatusId}
                onChange={(event) =>
                  updateFilter("contractStatusId", event.target.value)
                }
              >
                <option value="">همه وضعیت‌ها</option>
                {CONTRACT_STATUSES.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="field-label" htmlFor="contract-search-from">
                از تاریخ
              </label>
              <input
                id="contract-search-from"
                type="date"
                className="form-input"
                value={filters.fromDate}
                onChange={(event) =>
                  updateFilter("fromDate", event.target.value)
                }
              />
            </div>

            <div className="form-group">
              <label className="field-label" htmlFor="contract-search-to">
                تا تاریخ
              </label>
              <input
                id="contract-search-to"
                type="date"
                className="form-input"
                value={filters.toDate}
                onChange={(event) => updateFilter("toDate", event.target.value)}
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-clear"
              onClick={handleClear}
              disabled={isLoading || isDeactivating}
            >
              پاک‌سازی
            </button>
            <button
              type="submit"
              className="btn-submit"
              disabled={isLoading || isDeactivating}
            >
              {isLoading ? "در حال دریافت..." : "جستجو"}
            </button>
          </div>
        </form>

        {/* جدول نتایج */}
        <section className="contract-manage-results" aria-live="polite">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "1rem",
            }}
          >
            <h2 className="contract-manage-heading" style={{ margin: 0 }}>
              فهرست قراردادها ({totalItems})
            </h2>
            {totalPages > 1 && (
              <span style={{ fontSize: "0.875rem", color: "#666" }}>
                صفحه {currentPage} از {totalPages}
              </span>
            )}
          </div>

          {isLoading ? (
            <p className="contract-manage-message">در حال بارگذاری قراردادها...</p>
          ) : totalItems === 0 ? (
            <p className="contract-manage-message">قراردادی یافت نشد.</p>
          ) : (
            <>
              <div className="contract-manage-table-wrap">
                <table className="contract-manage-table">
                  <thead>
                    <tr>
                      <th>عنوان</th>
                      <th>وضعیت قرارداد</th>
                      <th>کد پیگیری</th>
                      <th>از تاریخ</th>
                      <th>تا تاریخ</th>
                      <th>عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentTableData.map((item, index) => {
                      const id = getContractId(item);
                      const inactive =
                        item.isActive === false ||
                        item.isDeactivated === true ||
                        (id != null && deactivatedIds.has(String(id)));
                      const status = CONTRACT_STATUSES.find(
                        (entry) =>
                          entry.id ===
                          Number(item.contractStatusId ?? item.statusId ?? item.status)
                      );

                      return (
                        <tr key={id ?? `contract-${index}`}>
                          <td>
                            {item.titleFa ||
                              item.titleEn ||
                              item.title ||
                              item.contractTitle ||
                              "—"}
                          </td>
                          <td>
                            {inactive ? (
                              <span className="contract-manage-inactive">
                                غیرفعال
                              </span>
                            ) : (
                              status?.label || "نامشخص"
                            )}
                          </td>
                          <td dir="ltr">
                            {item.trackingCode ||
                              item.code ||
                              item.contractCode ||
                              item.trackingNumber ||
                              "—"}
                          </td>
                          <td dir="ltr">
                            {item.startDate || item.fromDate || "—"}
                          </td>
                          <td dir="ltr">
                            {item.endDate || item.toDate || "—"}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="contract-manage-deactivate"
                              onClick={() => setSelectedContract(item)}
                              disabled={
                                inactive ||
                                id == null ||
                                isDeactivating ||
                                isLoading
                              }
                            >
                              غیرفعالسازی
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* کنترل صفحه‌بندی */}
              {totalPages > 1 && (
                <div
                  className="pagination-container"
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "8px",
                    marginTop: "1.25rem",
                  }}
                >
                  <button
                    type="button"
                    className="btn-clear"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    style={{ padding: "6px 12px" }}
                  >
                    قبلی
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "4px",
                          border: "1px solid #ccc",
                          backgroundColor:
                            currentPage === pageNum ? "#1976d2" : "#fff",
                          color: currentPage === pageNum ? "#fff" : "#333",
                          cursor: "pointer",
                        }}
                      >
                        {pageNum}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    className="btn-clear"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    style={{ padding: "6px 12px" }}
                  >
                    بعدی
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* مدال تایید غیرفعالسازی */}
      {selectedContract && (
        <div className="modal-overlay">
          <div
            className="contract-manage-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="contract-deactivate-title"
            aria-describedby="contract-deactivate-description"
          >
            <h2 id="contract-deactivate-title">تأیید غیرفعالسازی</h2>
            <p id="contract-deactivate-description">
              آیا از غیرفعالسازی قرارداد «
              {selectedContract.titleFa ||
                selectedContract.titleEn ||
                selectedContract.title ||
                selectedContract.contractTitle ||
                "بدون عنوان"}
              » اطمینان دارید؟
            </p>
            <div className="contract-manage-dialog-actions">
              <button
                type="button"
                className="btn-clear"
                onClick={() => setSelectedContract(null)}
                disabled={isDeactivating}
              >
                انصراف
              </button>
              <button
                type="button"
                className="contract-manage-deactivate"
                onClick={handleDeactivate}
                disabled={isDeactivating}
              >
                {isDeactivating ? "در حال غیرفعالسازی..." : "تأیید غیرفعالسازی"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContractManageList;
