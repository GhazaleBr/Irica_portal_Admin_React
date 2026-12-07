import React, { useRef, useState } from "react";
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
    throw new Error("ساختار پاسخ جستجوی قراردادها نامعتبر است.");
  }

  return {
    items,
    totalCount: Array.isArray(body)
      ? body.length
      : body?.totalCount ?? items.length,
  };
};

const ContractManageList = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [results, setResults] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [deactivatedIds, setDeactivatedIds] = useState(() => new Set());

  // پاسخ جستجوی قدیمی نباید نتایج جستجوی جدیدتر را بازنویسی کند.
  const searchRequestId = useRef(0);
  const lastSearchFilters = useRef(null);

  const updateFilter = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const runSearch = async (searchFilters) => {
    const requestId = ++searchRequestId.current;
    setIsSearching(true);
    setHasSearched(true);

    try {
      if (typeof contractService.searchContracts !== "function") {
        throw new Error("متد searchContracts در ContractService تعریف نشده است.");
      }

      const response = await contractService.searchContracts(searchFilters);
      if (requestId !== searchRequestId.current) return;

      const { items, totalCount: count } = normalizeResults(response);
      setResults(items);
      setTotalCount(count);
      lastSearchFilters.current = searchFilters;
    } catch (error) {
      if (requestId !== searchRequestId.current) return;
      setResults([]);
      setTotalCount(0);
      toast.error(getErrorMessage(error, "جستجوی قراردادها انجام نشد."));
    } finally {
      if (requestId === searchRequestId.current) {
        setIsSearching(false);
      }
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();

    if (filters.fromDate && filters.toDate && filters.toDate < filters.fromDate) {
      toast.warn("تاریخ پایان بازه نمی‌تواند قبل از تاریخ شروع باشد.");
      return;
    }

    runSearch({
      title: filters.title.trim(),
      companyName: filters.companyName.trim(),
      trackingCode: filters.trackingCode.trim(),
      contractStatusId:
        filters.contractStatusId === ""
          ? undefined
          : Number(filters.contractStatusId),
      fromDate: filters.fromDate || undefined,
      toDate: filters.toDate || undefined,
    });
  };

  const handleClear = () => {
    ++searchRequestId.current;
    setFilters(EMPTY_FILTERS);
    setResults([]);
    setTotalCount(0);
    setHasSearched(false);
    setIsSearching(false);
    lastSearchFilters.current = null;
  };

  const handleDeactivate = async () => {
    if (!selectedContract || isDeactivating) return;

    const contractId = getContractId(selectedContract);
    if (contractId == null) {
      toast.error("شناسه قرارداد در پاسخ سرور موجود نیست.");
      return;
    }

    setIsDeactivating(true);

    try {
      if (typeof contractService.deactivateContract !== "function") {
        throw new Error("متد deactivateContract در ContractService تعریف نشده است.");
      }

      await contractService.deactivateContract({
        contractId,
        deactivateAt: new Date().toISOString(),
      });

      setDeactivatedIds((prev) => new Set(prev).add(String(contractId)));
      setSelectedContract(null);
      toast.success("قرارداد با موفقیت غیرفعال شد.");

      if (lastSearchFilters.current) {
        await runSearch(lastSearchFilters.current);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "غیرفعالسازی قرارداد انجام نشد."));
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="contract-page contract-manage" dir="rtl">
      <div className="contract-card">
        <header className="contract-header">
          <div>
            <h1 className="contract-title">جستجو و غیرفعالسازی قراردادها</h1>
            <p className="contract-subtitle">
              قرارداد موردنظر را جستجو و پس از بررسی غیرفعال کنید.
            </p>
          </div>
          <span className="contract-badge">امور قراردادها</span>
        </header>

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
                از تاریخ شروع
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
                تا تاریخ شروع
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
              disabled={isDeactivating}
            >
              پاک‌سازی
            </button>
            <button
              type="submit"
              className="btn-submit"
              disabled={isSearching || isDeactivating}
            >
              {isSearching ? "در حال جستجو..." : "جستجو"}
            </button>
          </div>
        </form>

        <section className="contract-manage-results" aria-live="polite">
          {hasSearched && (
            <h2 className="contract-manage-heading">
              نتایج جستجو ({totalCount})
            </h2>
          )}

          {isSearching ? (
            <p className="contract-manage-message">در حال دریافت قراردادها...</p>
          ) : hasSearched && results.length === 0 ? (
            <p className="contract-manage-message">قراردادی یافت نشد.</p>
          ) : results.length > 0 ? (
            <div className="contract-manage-table-wrap">
              <table className="contract-manage-table">
                <thead>
                  <tr>
                    <th>عنوان</th>
                    <th>طرف قرارداد</th>
                    <th>کد پیگیری</th>
                    <th>تاریخ شروع</th>
                    <th>مبلغ (ریال)</th>
                    <th>وضعیت</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((item, index) => {
                    const id = getContractId(item);
                    const inactive =
                      item.isActive === false ||
                      item.isDeactivated === true ||
                      (id != null && deactivatedIds.has(String(id)));
                    const status = CONTRACT_STATUSES.find(
                      (entry) =>
                        entry.id === Number(item.contractStatusId)
                    );

                    return (
                      <tr key={id ?? `contract-${index}`}>
                        <td>{item.titleFa || item.titleEn || "—"}</td>
                        <td>
                          {item.companyNameFa ||
                            item.companyFa ||
                            item.companyNameEn ||
                            "—"}
                        </td>
                        <td dir="ltr">{item.trackingCode || "—"}</td>
                        <td dir="ltr">{item.startDate || "—"}</td>
                        <td dir="ltr">
                          {item.amount != null
                            ? Number(item.amount).toLocaleString("fa-IR")
                            : "—"}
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
                        <td>
                          <button
                            type="button"
                            className="contract-manage-deactivate"
                            onClick={() => setSelectedContract(item)}
                            disabled={
                              inactive ||
                              id == null ||
                              isDeactivating ||
                              isSearching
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
          ) : null}
        </section>
      </div>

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
              {selectedContract.titleFa || selectedContract.titleEn || "بدون عنوان"}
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
