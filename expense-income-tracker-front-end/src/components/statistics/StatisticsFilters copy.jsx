import React from "react";
export default function StatisticsFilters({
  filters,
  setFilters,
  accounts,
  currencies,
  period,
  setQuickPeriod,
  onApply,
  onReset,
}) {
  return (
    <section className="st-filter-panel fr-box-acc">
      <div className="st-filter-title">
        <strong>Filters</strong>
        <span className="fr-caption">
          Apply consistently across statistics and reports
        </span>
      </div>
      <div className="st-filter-grid">
        <label>
          Start date
          <input
            className="form-control bb-input"
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters((p) => ({ ...p, startDate: e.target.value, page: 0 }))
            }
          />
        </label>
        <label>
          End date
          <input
            className="form-control bb-input"
            type="date"
            min={filters.startDate}
            value={filters.endDate}
            onChange={(e) =>
              setFilters((p) => ({ ...p, endDate: e.target.value, page: 0 }))
            }
          />
        </label>
        <label>
          Account
          <select
            className="form-select bb-select"
            value={filters.accountId}
            onChange={(e) => {
              const a = accounts.find((x) => String(x.id) === e.target.value);
              setFilters((p) => ({
                ...p,
                accountId: e.target.value,
                currency: a?.currency || p.currency,
                page: 0,
              }));
            }}
          >
            <option value="">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.accname || a.accountName || a.name || `Account ${a.id}`} ·{" "}
                {a.currency || "MMK"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Currency
          <select
            className="form-select bb-select"
            value={filters.currency}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                accountId: "",
                currency: e.target.value,
                page: 0,
              }))
            }
          >
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Transaction type
          <select
            className="form-select bb-select"
            value={filters.type}
            onChange={(e) =>
              setFilters((p) => ({ ...p, type: e.target.value, page: 0 }))
            }
          >
            <option value="">All types</option>
            {["INCOME", "EXPENSE", "TRANSFER", "SUBSCRIPTION"].map((t) => (
              <option key={t} value={t}>
                {t[0] + t.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="st-filter-bottom">
        <div className="st-quick-filters">
          {[
            ["7D", "7 days"],
            ["30D", "30 days"],
            ["WEEKLY", "This week"],
            ["MONTHLY", "This month"],
            ["YEARLY", "This year"],
          ].map(([v, l]) => (
            <button
              type="button"
              key={v}
              className={`st-quick-btn ${period === v ? "active" : ""}`}
              onClick={() => setQuickPeriod(v)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn-ghost" onClick={onReset}>
            Reset
          </button>
          <button type="button" className="btn-gold" onClick={onApply}>
            Apply filters
          </button>
        </div>
      </div>
    </section>
  );
}
