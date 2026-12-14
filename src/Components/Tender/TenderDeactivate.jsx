import React, { useCallback, useEffect, useMemo, useState } from 'react';
import tenderService from '../../services/TenderService'
import './TenderForm.css';
import './TenderDeactivate.css';

const searchFields = [
  { name: 'publishDate', label: 'تاریخ انتشار', type: 'date' },
  { name: 'titleFa', label: 'عنوان فارسی', type: 'text' },
  { name: 'serialNumber', label: 'شماره سریال', type: 'text' },
  { name: 'publisherUnit', label: 'واحد ناشر', type: 'text' },
];

const initialFilters = {
  publishDate: '',
  titleFa: '',
  serialNumber: '',
  publisherUnit: '',
};

const ITEMS_PER_PAGE = 10;

const isInactive = (tender) => {
  if (typeof tender.isActive === 'boolean') {
    return !tender.isActive;
  }

  return (
    Boolean(tender.deactivateAt) &&
    Date.parse(tender.deactivateAt) <= Date.now()
  );
};

const getErrorMessage = (error, fallback) => {
  const message = error?.response?.data?.message;

  if (typeof message === 'string' && message.trim()) {
    return message;
  }

  if (Array.isArray(message) && message.length) {
    return message.join('، ');
  }

  return fallback;
};

// پاسخ API ممکن است آرایه مستقیم یا آرایه‌ای داخل یکی از کلیدها باشد.
const extractTendersList = (response) => {
  if (Array.isArray(response)) return response;

  if (response && typeof response === 'object') {
    const possibleLists = [
      response.data,
      response.items,
      response.result,
      response.tenders,
      response.content,
    ];

    const list = possibleLists.find(Array.isArray);
    if (list) return list;
  }

  return [];
};

const getPublisherUnitName = (publisherUnit) => {
  if (typeof publisherUnit === 'string') return publisherUnit;

  if (publisherUnit && typeof publisherUnit === 'object') {
    return (
      publisherUnit.name ||
      publisherUnit.title ||
      publisherUnit.titleFa ||
      ''
    );
  }

  return '';
};

const normalizeText = (value) =>
  String(value ?? '')
    .trim()
    .toLocaleLowerCase('fa');

export default function TenderDeactivate() {
  const [allTenders, setAllTenders] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingId, setPendingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const isBusy = isLoading || pendingId !== null;

  // دریافت همه مناقصات از API فقط بدون پارامتر؛ فیلتر در مرورگر انجام می‌شود.
  const fetchTenders = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await tenderService.searchTenders();
      setAllTenders(extractTendersList(response));
      setCurrentPage(1);
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, 'دریافت فهرست مناقصات انجام نشد.')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTenders();
  }, [fetchTenders]);

  const filteredTenders = useMemo(() => {
    const titleFilter = normalizeText(appliedFilters.titleFa);
    const serialFilter = normalizeText(appliedFilters.serialNumber);
    const unitFilter = normalizeText(appliedFilters.publisherUnit);
    const dateFilter = appliedFilters.publishDate.trim();

    return allTenders.filter((tender) => {
      const title = normalizeText(tender.titleFa);
      const serialNumber = normalizeText(tender.serialNumber);
      const publisherUnit = normalizeText(
        getPublisherUnitName(tender.publisherUnit)
      );
      const publishDate = String(tender.publishDate ?? '').slice(0, 10);

      if (titleFilter && !title.includes(titleFilter)) return false;
      if (serialFilter && !serialNumber.includes(serialFilter)) return false;
      if (unitFilter && !publisherUnit.includes(unitFilter)) return false;
      if (dateFilter && publishDate !== dateFilter) return false;

      return true;
    });
  }, [allTenders, appliedFilters]);

  const totalPages = Math.ceil(filteredTenders.length / ITEMS_PER_PAGE);
  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const paginatedTenders = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredTenders.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredTenders, safeCurrentPage]);

  const handleChange = ({ target: { name, value } }) => {
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setCurrentPage(1);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleDeactivate = async (tender) => {
    if (isBusy || isInactive(tender)) return;

    const title =
      tender.titleFa || tender.serialNumber || tender.id || 'بدون عنوان';

    if (!window.confirm(`مناقصه «${title}» غیرفعال شود؟`)) return;

    setPendingId(tender.id);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await tenderService.deactivateTender(tender.id);

      setAllTenders((current) =>
        current.map((item) =>
          item.id === tender.id
            ? { ...item, isActive: false }
            : item
        )
      );

      setSuccessMessage(`مناقصه «${title}» غیرفعال شد.`);
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, 'غیرفعال‌سازی مناقصه انجام نشد.')
      );
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="tender-form" dir="rtl">
      <header className="tender-form-header">
        <h1>جستجو و غیرفعال‌سازی مناقصات</h1>
      </header>

      <form className="tender-form-section" onSubmit={handleSearch}>
        <div className="tender-form-grid">
          {searchFields.map(({ name, label, type }) => (
            <label key={name} className="tender-field">
              <span>{label}</span>
              <input
                name={name}
                type={type}
                value={filters[name]}
                onChange={handleChange}
                dir={name === 'serialNumber' ? 'auto' : undefined}
                disabled={isBusy}
              />
            </label>
          ))}
        </div>

        <div className="tender-form-actions">
          <button
            type="submit"
            className="tender-button tender-button-primary"
            disabled={isBusy}
          >
            جستجو
          </button>

          <button
            type="button"
            className="tender-button"
            onClick={handleResetFilters}
            disabled={isBusy}
          >
            پاک کردن فیلترها
          </button>


        </div>
      </form>

      {errorMessage && (
        <div className="tender-form-error" role="alert">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="tender-form-success" role="status">
          {successMessage}
        </div>
      )}

      <section className="tender-form-section" aria-busy={isLoading}>
        {isLoading && <p role="status">در حال دریافت مناقصات…</p>}

        {!isLoading && allTenders.length === 0 && !errorMessage && (
          <p role="status">مناقصه‌ای یافت نشد.</p>
        )}

        {!isLoading &&
          allTenders.length > 0 &&
          filteredTenders.length === 0 && (
            <p role="status">مناقصه‌ای با این مشخصات یافت نشد.</p>
          )}

        {!isLoading && paginatedTenders.length > 0 && (
          <>
            <div className="tender-results-scroll">
              <table
                className="tender-results-table"
                aria-label="فهرست مناقصات"
              >
                <thead>
                  <tr>
                    <th scope="col">عنوان مناقصه</th>
                    <th scope="col">تاریخ انتشار</th>
                    <th scope="col">شماره سریال</th>
                    <th scope="col">واحد ناشر</th>
                    <th scope="col">عملیات</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedTenders.map((tender) => {
                    const inactive = isInactive(tender);

                    return (
                      <tr key={tender.id}>
                        <td>{tender.titleFa || '—'}</td>
                        <td>
                          <bdi>
                            {tender.publishDate
                              ? String(tender.publishDate).slice(0, 10)
                              : '—'}
                          </bdi>
                        </td>
                        <td>
                          <bdi>{tender.serialNumber || '—'}</bdi>
                        </td>
                        <td>
                          {getPublisherUnitName(tender.publisherUnit) || '—'}
                        </td>
                        <td>
                          {inactive ? (
                            <span>غیرفعال</span>
                          ) : (
                            <button
                              type="button"
                              className="tender-button tender-results-deactivate"
                              onClick={() => handleDeactivate(tender)}
                              disabled={isBusy}
                            >
                              {pendingId === tender.id
                                ? 'در حال غیرفعال‌سازی…'
                                : 'غیرفعال‌سازی'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <nav
                className="tender-pagination"
                aria-label="صفحه‌بندی مناقصات"
              >
                <button
                  type="button"
                  className="tender-button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(page - 1, 1))
                  }
                  disabled={safeCurrentPage === 1 || isBusy}
                >
                  صفحه قبل
                </button>

                <span>
                  صفحه {safeCurrentPage} از {totalPages} — مجموع نتایج:{' '}
                  {filteredTenders.length}
                </span>

                <button
                  type="button"
                  className="tender-button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(page + 1, totalPages)
                    )
                  }
                  disabled={safeCurrentPage === totalPages || isBusy}
                >
                  صفحه بعد
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
