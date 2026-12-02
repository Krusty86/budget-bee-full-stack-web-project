import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAccounts } from "../reducers/AccountSlice";
import { selectAccounts } from "../selectors/accountSelector";
import {
  fetchStatistics,
  fetchStatisticsLedger,
  exportStatisticsFile,
} from "../reducers/StatisticsSlice";
import {
  selectStatistics,
  selectStatisticsLoading,
  selectStatisticsError,
  selectStatisticsLedger,
  selectStatisticsLedgerLoading,
} from "../selectors/statisticsSelector";
import MetricCard from "../components/statistics/MetricCard";
import TrendChart from "../components/statistics/TrendChart";
import CategoryBreakdown from "../components/statistics/CategoryBreakdown";
import StatisticsFilters from "../components/statistics/StatisticsFilters";
import StatisticsTabs from "../components/statistics/StatisticsTabs";
import LedgerTable from "../components/statistics/LedgerTable";
import "../assets/css/statistics.css";
import PieChart from "../components/statistics/PieChart";

const today = new Date();
const dateString = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
const money = (v, c = "MMK") =>
  `${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c}`;
const arr = (v) =>
  Array.isArray(v) ? v : v?.content || v?.items || v?.records || [];
const StatisticsPage = () => {
  const dispatch = useDispatch(),
    accounts = useSelector(selectAccounts) || [];
  const data = useSelector(selectStatistics),
    loading = useSelector(selectStatisticsLoading),
    error = useSelector(selectStatisticsError);
  const ledger = useSelector(selectStatisticsLedger),
    ledgerLoading = useSelector(selectStatisticsLedgerLoading);
  const ledgerMeta = useSelector((s) => s.statistics || {});
  const [activeTab, setActiveTab] = useState("Overview"),
    [period, setPeriod] = useState("MONTHLY");
  const [filters, setFilters] = useState({
    startDate: dateString(monthStart),
    endDate: dateString(today),
    accountId: "",
    currency: "MMK",
    type: "",
    category: "",
    keyword: "",
    page: 0,
    size: 20,
  });
  const selectedAccount = accounts.find(
    (a) => String(a.id) === String(filters.accountId),
  );
  const currencies = [
    ...new Set(accounts.map((a) => a.currency).filter(Boolean)),
  ];
  const currency = selectedAccount?.currency || filters.currency || "MMK";
  const queryFilters = useMemo(
    () => ({
      startDate: filters.startDate,
      endDate: filters.endDate,
      accountId: filters.accountId || undefined,
      currency,
      interval: period,
    }),
    [filters.startDate, filters.endDate, filters.accountId, currency, period],
  );
  const ledgerFilters = useMemo(
    () => ({
      ...filters,
      accountId: filters.accountId || undefined,
      type: filters.type || undefined,
      category: filters.category || undefined,
      keyword: filters.keyword || undefined,
    }),
    [filters],
  );
  const loadAll = useCallback(() => {
    dispatch(fetchStatistics(queryFilters));
    dispatch(fetchStatisticsLedger(ledgerFilters));
  }, [dispatch, queryFilters, ledgerFilters]);
  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);
  useEffect(() => {
    loadAll();
  }, [loadAll]);
  const setQuickPeriod = (value) => {
    const end = new Date(),
      start = new Date(end);
    if (value === "7D") start.setDate(end.getDate() - 6);
    else if (value === "30D") start.setDate(end.getDate() - 29);
    else if (value === "WEEKLY") {
      const day = (end.getDay() + 6) % 7;
      start.setDate(end.getDate() - day);
    } else if (value === "MONTHLY") start.setDate(1);
    else if (value === "YEARLY") start.setMonth(0, 1);
    setPeriod(value === "7D" || value === "30D" ? "DAILY" : value);
    setFilters((p) => ({
      ...p,
      startDate: dateString(start),
      endDate: dateString(end),
      page: 0,
    }));
  };
  const reset = () => {
    setPeriod("MONTHLY");
    setFilters((p) => ({
      ...p,
      startDate: dateString(monthStart),
      endDate: dateString(today),
      accountId: "",
      currency: "MMK",
      type: "",
      category: "",
      keyword: "",
      page: 0,
    }));
  };
  const exportFile = async (format) => {
    const result = await dispatch(
      exportStatisticsFile({
        filters: { ...ledgerFilters, format },
        format,
        reportType: "LEDGER",
      }),
    );
    if (exportStatisticsFile.fulfilled.match(result)) {
      const blob = result.payload.blob,
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `budget-bee-ledger-${dateString(new Date())}.${format === "EXCEL" ? "xlsx" : format === "PDF" ? "pdf" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
  };
  const overview = data.overview || {},
    balance = data.balance || {},
    cash = data.cashFlow || {},
    spending = data.spending || {},
    assets = data.assets || {};
  const balanceTrend = arr(data.balanceTrend?.points || data.balanceTrend),
    cashTrend = arr(data.cashFlowTrend?.points || data.cashFlowTrend);
  const categoryRows = arr(data.categories),
    spendingTrend = arr(data.spendingTrend?.points || data.spendingTrend),
    comparisons = arr(data.comparison?.items || data.comparison);
  const fmt = (v) => money(v, currency);
  const showBalance = activeTab === "Overview" || activeTab === "Balance";
  const showCash = activeTab === "Overview" || activeTab === "Cash Flow";
  const showSpending = activeTab === "Overview" || activeTab === "Spending";
  const [comparisonPage, setComparisonPage] = useState(1);
  const [comparisonPageSize, setComparisonPageSize] = useState(5);

  const comparisonTotalPages = Math.max(
    1,
    Math.ceil(comparisons.length / comparisonPageSize),
  );

  const comparisonStart = (comparisonPage - 1) * comparisonPageSize;

  const paginatedComparisons = comparisons.slice(
    comparisonStart,
    comparisonStart + comparisonPageSize,
  );

  useEffect(() => {
    setComparisonPage(1);
  }, [comparisons.length, comparisonPageSize]);
  return (
    <main className="statistics-page container-fluid px-0">
      <header className="st-page-header">
        <section className="bb-tx-hero">
          <div className="bb-tx-heading">
            <span className="bb-tx-eyebrow">BUDGETBEE / STATISTICS</span>
            <h1 className="bb-tx-title mb-2">Statistics</h1>
            <p className="bb-tx-description mb-0">
              A clearer view of your balances, cash flow and spending.
            </p>
          </div>
          <div className="st-header-actions">
            <button className="btn-ghost" onClick={loadAll} disabled={loading}>
              ↻ Refresh
            </button>
            <button className="btn-gold" onClick={() => exportFile("PDF")}>
              Export Report
            </button>
          </div>
        </section>
      </header>
      <StatisticsFilters
        filters={filters}
        setFilters={setFilters}
        accounts={accounts}
        currencies={currencies.length ? currencies : ["MMK"]}
        period={period}
        setQuickPeriod={setQuickPeriod}
        onApply={loadAll}
        onReset={reset}
      />
      <StatisticsTabs activeTab={activeTab} onChange={setActiveTab} />
      {error && (
        <div className="bb-pf-feedback bb-pf-feedback-error mb-3" role="alert">
          {error}
        </div>
      )}
      {loading && (
        <div className="st-loading">Updating financial analytics…</div>
      )}
      {showBalance && (
        <>
          <div className="st-metric-grid">
            <MetricCard
              label="Total balance"
              value={fmt(balance.totalBalance ?? overview.totalBalance)}
              note="Current selected-currency balance"
              tone="st-gold"
            />
            <MetricCard
              label="Income"
              value={fmt(cash.totalIncome ?? overview.totalIncome)}
              note="Selected period"
              tone="st-positive"
            />
            <MetricCard
              label="Expenses"
              value={fmt(cash.totalExpense ?? overview.totalExpense)}
              note="Selected period"
              tone="st-negative"
            />
            <MetricCard
              label="Net cash flow"
              value={fmt(cash.netCashFlow ?? overview.netCashFlow)}
              note="Income less expenses"
              tone="st-gold"
            />
          </div>
          <div className="st-two-columns">
            <TrendChart
              title="Balance over time"
              rows={balanceTrend}
              valueKey="balance"
              labelKey="label"
              currency={currency}
            />
            {/* ACCOUNT BALANCES CARD */}
            {(() => {
              const accountList = arr(
                balance.accounts || overview.accounts || accounts,
              );
              const balancesByCurrency = accountList.reduce((acc, a) => {
                const curr = a.currency || currency || "MMK";
                const amt = Number(a.balance ?? a.amount ?? 0);
                acc[curr] = (acc[curr] || 0) + amt;
                return acc;
              }, {});

              return (
                <section className="fr-box flex-grow-1">
                  <span className="fr-top-glow fr-glow-income" />
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <div>
                      <div className="fr-label">Assets</div>
                      <div className="fr-subtag">
                        Current balances from your accounts
                      </div>
                    </div>
                    <span className="fr-pill-tag fr-tag-income">ACCOUNTS</span>
                  </div>

                  <div className="mb-3">
                    {Object.entries(balancesByCurrency).length > 0 ? (
                      Object.entries(balancesByCurrency).map(
                        ([curr, amount]) => (
                          <div key={curr} className="fr-value fr-value-gold">
                            {Number(amount || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            <span className="fs-6 fw-semibold">{curr}</span>
                          </div>
                        ),
                      )
                    ) : (
                      <div className="fr-value fr-value-gold">
                        {loading
                          ? "Loading..."
                          : fmt(balance.totalBalance ?? overview.totalBalance)}
                      </div>
                    )}
                  </div>

                  <div className="d-flex flex-column gap-2">
                    {accountList.length > 0 ? (
                      accountList.map((account, i) => {
                        const accCurr = account.currency || currency || "MMK";
                        const accAmt = Number(
                          account.balance ?? account.amount ?? 0,
                        );
                        return (
                          <div
                            key={
                              account.accountId ??
                              account.id ??
                              account.name ??
                              i
                            }
                            className="glass-panel p-2 px-3 d-flex align-items-center justify-content-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="fr-caption fw-semibold text-light text-truncate">
                                {account.accountName ||
                                  account.accname ||
                                  account.name ||
                                  "Account"}
                              </div>
                              {(account.note ||
                                account.accountType ||
                                account.type) && (
                                <div className="fr-subtag mt-0">
                                  {account.note ||
                                    account.accountType ||
                                    account.type}
                                </div>
                              )}
                            </div>
                            <div className="fr-caption fw-bold text-light text-nowrap">
                              {Number(accAmt).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}{" "}
                              {accCurr}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="fr-subtag text-center py-2">
                        {loading
                          ? "Loading accounts..."
                          : "No financial accounts found."}
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}
            {/* <section className="st-panel fr-box-acc">
              <div className="st-panel-heading">
                <h3>Account balances</h3>
              </div>
              {arr(balance.accounts || overview.accounts).map((a, i) => (
                <div className="st-account-row" key={a.accountId || a.id || i}>
                  <span>{a.accountName || a.accname || "Account"}</span>
                  <strong>{money(a.balance, a.currency || currency)}</strong>
                </div>
              ))}
              {!arr(balance.accounts || overview.accounts).length && (
                <div className="st-empty">No account balances available.</div>
              )}
            </section> */}
          </div>
        </>
      )}
      {showCash && (
        <div className="st-two-columns">
          <TrendChart
            title="Cash-flow trend"
            rows={cashTrend}
            valueKey="netCashFlow"
            labelKey="periodLabel"
            currency={currency}
          />

          {/* INCOME VS EXPENSES */}
          <section className="st-panel fr-box-acc st-comparison-panel">
            {/* HEADER */}
            <div className="st-panel-heading st-comparison-heading">
              <div>
                <h3>Income vs Expenses</h3>
                <p className="st-comparison-subtitle">
                  Compare your financial activity across periods
                </p>
              </div>

              <div className="st-comparison-total">
                <span>{comparisons.length} periods</span>
              </div>
            </div>

            {comparisons.length > 0 ? (
              <>
                {/* COLUMN HEADERS */}
                <div className="st-comparison-columns">
                  <span>Period</span>
                  <span>Financial breakdown</span>
                  <span>Income / Expense</span>
                  <span>Net cash flow</span>
                </div>

                {/* COMPARISON ROWS */}
                <div className="st-comparison-list">
                  {paginatedComparisons.map((r, i) => {
                    const inc = Number(r.income || 0);
                    const exp = Number(r.expense || 0);

                    const max = Math.max(1, inc, exp);
                    const net = inc - exp;

                    const incomeWidth = (inc / max) * 100;
                    const expenseWidth = (exp / max) * 100;

                    const total = inc + exp;

                    const incomePercent = total
                      ? ((inc / total) * 100).toFixed(1)
                      : "0.0";

                    const expensePercent = total
                      ? ((exp / total) * 100).toFixed(1)
                      : "0.0";

                    return (
                      <div className="st-comparison-row" key={r.period || i}>
                        {/* PERIOD */}
                        <div className="st-comparison-period">
                          <span className="st-comparison-period-dot" />
                          <div>
                            <strong>{r.periodLabel || r.period}</strong>
                            <small>Financial period</small>
                          </div>
                        </div>

                        {/* BARS */}
                        <div className="st-comparison-bars">
                          <div className="st-comparison-bar-item">
                            <div className="st-comparison-bar-meta">
                              <span>
                                <i className="st-income-indicator" />
                                Income
                              </span>
                              <small>{incomePercent}%</small>
                            </div>

                            <div className="st-comparison-track">
                              <div
                                className="st-comparison-fill st-income-fill"
                                style={{
                                  width: `${incomeWidth}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="st-comparison-bar-item">
                            <div className="st-comparison-bar-meta">
                              <span>
                                <i className="st-expense-indicator" />
                                Expenses
                              </span>
                              <small>{expensePercent}%</small>
                            </div>

                            <div className="st-comparison-track">
                              <div
                                className="st-comparison-fill st-expense-fill"
                                style={{
                                  width: `${expenseWidth}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* AMOUNTS */}
                        <div className="st-comparison-amounts">
                          <strong className="st-income-text">
                            {money(inc, currency)}
                          </strong>

                          <strong className="st-expense-text">
                            {money(exp, currency)}
                          </strong>
                        </div>

                        {/* NET CASH FLOW */}
                        <div className="st-comparison-net">
                          <span
                            className={
                              net >= 0 ? "st-net-positive" : "st-net-negative"
                            }
                          >
                            {net > 0 ? "+" : ""}
                            {money(net, currency)}
                          </span>

                          <small>
                            {net > 0
                              ? "Surplus"
                              : net < 0
                                ? "Deficit"
                                : "Balanced"}
                          </small>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* FOOTER / PAGINATION */}
                <div className="st-comparison-footer">
                  <div className="st-comparison-page-info">
                    Showing{" "}
                    <strong>
                      {comparisonStart + 1}
                      {" - "}
                      {Math.min(
                        comparisonStart + comparisonPageSize,
                        comparisons.length,
                      )}
                    </strong>{" "}
                    of <strong>{comparisons.length}</strong> periods
                  </div>

                  <div className="st-comparison-pagination">
                    <label className="st-page-size">
                      <span>Rows</span>

                      <select
                        value={comparisonPageSize}
                        onChange={(e) => {
                          setComparisonPageSize(Number(e.target.value));
                        }}
                      >
                        <option value={5}>5</option>
                        <option value={8}>8</option>
                        <option value={10}>10</option>
                        <option value={15}>15</option>
                      </select>
                    </label>

                    <button
                      type="button"
                      className="st-page-btn"
                      disabled={comparisonPage <= 1}
                      onClick={() =>
                        setComparisonPage((p) => Math.max(1, p - 1))
                      }
                      aria-label="Previous page"
                    >
                      &lsaquo;
                    </button>

                    <span className="st-page-current">
                      {comparisonPage}
                      <span>/</span>
                      {comparisonTotalPages}
                    </span>

                    <button
                      type="button"
                      className="st-page-btn"
                      disabled={comparisonPage >= comparisonTotalPages}
                      onClick={() =>
                        setComparisonPage((p) =>
                          Math.min(comparisonTotalPages, p + 1),
                        )
                      }
                      aria-label="Next page"
                    >
                      &rsaquo;
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="st-comparison-empty">
                <div className="st-comparison-empty-icon">
                  <i className="bi bi-bar-chart-line" />
                </div>

                <strong>No comparison data available</strong>

                <span>
                  Income and expense comparisons will appear here once
                  transactions are recorded.
                </span>
              </div>
            )}

            {/* LEGEND */}
            {comparisons.length > 0 && (
              <div className="st-chart-legend st-comparison-legend">
                <span>
                  <i className="st-income-indicator" />
                  Income
                </span>

                <span>
                  <i className="st-expense-indicator" />
                  Expenses
                </span>
              </div>
            )}
          </section>
        </div>
      )}
      {showSpending && (
        <div className="st-two-columns">
          <PieChart rows={categoryRows} currency={currency} />
          <TrendChart
            title="Spending trend"
            rows={spendingTrend}
            valueKey="amount"
            labelKey="label"
            currency={currency}
          />
        </div>
      )}
      {activeTab === "Reports" && (
        <>
          <div className="st-metric-grid">
            <MetricCard
              label="Total income"
              value={fmt(cash.totalIncome)}
              tone="st-positive"
            />
            <MetricCard
              label="Total expenses"
              value={fmt(cash.totalExpense)}
              tone="st-negative"
            />
            <MetricCard
              label="Average daily spending"
              value={fmt(spending.averageDailySpending)}
            />
            <MetricCard
              label="Savings rate"
              value={`${Number(cash.savingsRate || 0).toFixed(1)}%`}
            />
          </div>
          <section className="st-panel fr-box-acc">
            <div className="st-panel-heading">
              <h3>Period comparison</h3>
            </div>
            <div className="table-responsive">
              <table className="table st-ledger-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Income</th>
                    <th>Expenses</th>
                    <th>Net cash flow</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisons.map((r, i) => (
                    <tr key={r.period || i}>
                      <td>{r.periodLabel || r.period}</td>
                      <td className="st-positive">{fmt(r.income)}</td>
                      <td className="st-negative">{fmt(r.expense)}</td>
                      <td>{fmt(r.netCashFlow)}</td>
                    </tr>
                  ))}
                  {!comparisons.length && (
                    <tr>
                      <td colSpan="4" className="text-center">
                        No comparison data available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {activeTab === "Assets" && (
        <>
          <div className="st-metric-grid">
            <MetricCard
              label="Total assets"
              value={fmt(assets.totalAssets)}
              note="Owned financial balances"
              tone="st-positive"
            />
            <MetricCard
              label="Total liabilities"
              value="Not tracked"
              note="Liability accounts are not modeled"
              tone="st-negative"
            />
            <MetricCard
              label="Net worth"
              value="Unavailable"
              note="Requires liability tracking"
              tone="st-gold"
            />
            <MetricCard
              label="Accounts included"
              value={String(assets.accountCount ?? accounts.length)}
            />
          </div>
          <p className="fr-caption">
            Account balances are shown as assets only. Net worth is not
            calculated because liabilities are not represented in the current
            account model.
          </p>
        </>
      )}
      {(activeTab === "Overview" || activeTab === "Reports") && (
        <div className="st-ledger-tools fr-box-acc">
          <div>
            <h3>All records</h3>
            <p className="fr-caption mb-0">
              Search and filter the underlying transaction ledger.
            </p>
          </div>
          <div className="st-ledger-search">
            <input
              className="form-control bb-input"
              placeholder="Search descriptions…"
              value={filters.keyword}
              onChange={(e) =>
                setFilters((p) => ({ ...p, keyword: e.target.value, page: 0 }))
              }
            />
            <select
              className="form-select bb-select"
              value={filters.category}
              onChange={(e) =>
                setFilters((p) => ({ ...p, category: e.target.value, page: 0 }))
              }
            >
              <option value="">All categories</option>
              {categoryRows.map((c, i) => (
                <option key={c.category || i} value={c.category}>
                  {c.categoryName || c.category}
                </option>
              ))}
            </select>
            <button className="btn-gold" onClick={loadAll}>
              Search
            </button>
          </div>
        </div>
      )}
      {(activeTab === "Overview" || activeTab === "Reports") && (
        <LedgerTable
          rows={ledger}
          loading={ledgerLoading}
          page={filters.page}
          size={filters.size}
          total={ledgerMeta.ledgerTotalElements}
          onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
          onExport={exportFile}
        />
      )}
      {activeTab !== "Overview" && activeTab !== "Reports" && (
        <div className="st-drilldown-link">
          <button className="btn-ghost" onClick={() => setActiveTab("Reports")}>
            View detailed ledger and reports →
          </button>
        </div>
      )}
    </main>
  );
};
export default StatisticsPage;
