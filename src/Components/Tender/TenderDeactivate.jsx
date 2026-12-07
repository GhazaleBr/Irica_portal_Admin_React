import React, { useState } from 'react';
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

const isInactive = (tender) => {
  if (typeof tender.isActive === 'boolean') {
    return !tender.isActive;
  }

  return Boolean(tender.deactivateAt) &&
    Date.parse(tender.deactivateAt) <= Date.now();
};

const getErrorMessage = (error, fallback) => {
  const message = error?.response?.data?.message;

  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message) && message.length) return message.join('، ');

  return fallback;
};

export default function TenderDeactivate({ searchTenders, deactivateTender }) {
  const [filters, setFilters] = useState(initialFilters);
  const [tenders, setTenders] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [pendingId, setPendingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const isBusy = isSearching || pendingId !== null;

  const handleChange = ({ target: { name, value } }) => {
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    const params = {};
    for (const { name } of searchFields) {
      const value = filters[name].trim();
      if (value) params[name] = value;
    }

    setIsSearching(true);
    setTenders(null);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const results = await searchTenders(params);
      setTenders(results);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'جستجوی مناقصات انجام نشد.'));
    } finally {
      setIsSearching(false);
    }
  };

  const handleDeactivate = async (tender) => {
    if (isBusy || isInactive(tender)) return;

    const title = tender.titleFa || tender.serialNumber || tender.id;
    if (!window.confirm(`مناقصه «${title}» غیرفعال شود؟`)) return;

    setPendingId(tender.id);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await deactivateTender(tender.id);
      setTenders((current) => current.map((item) => (
        item.id === tender.id ? { ...item, isActive: false } : item
      )));
      setSuccessMessage(`مناقصه «${title}» غیرفعال شد.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'غیرفعال‌سازی مناقصه انجام نشد.'));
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
            {isSearching ? 'در حال جستجو…' : 'جستجو'}
          </button>
        </div>
      </form>

      {errorMessage && (
        <div className="tender-form-error" role="alert">{errorMessage}</div>
      )}
      {successMessage && (
        <div className="tender-form-success" role="status">{successMessage}</div>
      )}

      <section className="tender-form-section" aria-busy={isSearching}>
        {tenders?.length === 0 && <p role="status">مناقصه‌ای یافت نشد.</p>}

        {tenders?.length > 0 && (
          <div className="tender-results-scroll">
            <table className="tender-results-table" aria-label="نتایج جستجوی مناقصات">
              <thead>
                <tr>
                  <th scope="col">عنوان</th>
                  <th scope="col">شماره سریال</th>
                  <th scope="col">واحد ناشر</th>
                  <th scope="col">تاریخ انتشار</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {tenders.map((tender) => {
                  const inactive = isInactive(tender);

                  return (
                    <tr key={tender.id}>
                      <td>{tender.titleFa || '—'}</td>
                      <td><bdi>{tender.serialNumber || '—'}</bdi></td>
                      <td>{tender.publisherUnit || '—'}</td>
                      <td><bdi>{tender.publishDate?.slice(0, 10) || '—'}</bdi></td>
                      <td>{inactive ? 'غیرفعال' : 'فعال'}</td>
                      <td>
                        {!inactive && (
                          <button
                            type="button"
                            className="tender-button tender-results-deactivate"
                            onClick={() => handleDeactivate(tender)}
                            disabled={isBusy}
                          >
                            {pendingId === tender.id ? 'در حال غیرفعال‌سازی…' : 'غیرفعال‌سازی'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
