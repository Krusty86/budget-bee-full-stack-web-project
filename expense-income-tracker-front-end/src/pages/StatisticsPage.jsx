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
import StatisticsFilters from "../components/statistics/StatisticsFilters";
import StatisticsTabs from "../components/statistics/StatisticsTabs";
import LedgerTable from "../components/statistics/LedgerTable";
import "../assets/css/statistics.css";
import PieChart from "../components/statistics/PieChart";
import {
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import CurrencyBalanceChart from "../components/statistics/CurrencyBalanceChart";
import { useLocation } from "react-router-dom";

const today = new Date();
const dateString = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
const money = (v, c = "MMK") =>
  `${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c}`;
const arr = (v) =>
  Array.isArray(v) ? v : v?.content || v?.items || v?.records || [];

const StatisticsPage = () => {
  const location = useLocation();
  const dispatch = useDispatch(),
    accounts = useSelector(selectAccounts) || [];
  const data = useSelector(selectStatistics),
    loading = useSelector(selectStatisticsLoading),
    error = useSelector(selectStatisticsError);
  const ledger = useSelector(selectStatisticsLedger),
    ledgerLoading = useSelector(selectStatisticsLedgerLoading);
  const ledgerMeta = useSelector((s) => s.statistics || {});
  const [activeTab, setActiveTab] = useState(
    () => location.state?.activeTab || "Overview",
  );
  const [period, setPeriod] = useState("MONTHLY");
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
  useEffect(() => {
    const targetTab = location.state?.activeTab;

    if (
      targetTab &&
      [
        "Overview",
        "Cash Flow",
        "Reports",
        "Balance",
        "Spending",
        "Assets",
      ].includes(targetTab)
    ) {
      setActiveTab(targetTab);
    }
  }, [location.key, location.state]);
  const [comparisonPage, setComparisonPage] = useState(1);
  const [comparisonPageSize, setComparisonPageSize] = useState(5);

  // Only show periods with at least one actual transaction.
  const activeComparisons = useMemo(
    () =>
      comparisons.filter((r) => {
        const income = Number(r.income ?? 0);
        const expense = Number(r.expense ?? 0);

        return (
          (Number.isFinite(income) && income !== 0) ||
          (Number.isFinite(expense) && expense !== 0)
        );
      }),
    [comparisons],
  );

  // Calculate pagination using filtered records.
  const comparisonTotalPages = Math.max(
    1,
    Math.ceil(activeComparisons.length / comparisonPageSize),
  );

  // Prevent an invalid page after filtering.
  const safeComparisonPage = Math.min(comparisonPage, comparisonTotalPages);

  const comparisonStart = (safeComparisonPage - 1) * comparisonPageSize;

  const paginatedComparisons = activeComparisons.slice(
    comparisonStart,
    comparisonStart + comparisonPageSize,
  );

  // Reset page when data or page size changes.
  useEffect(() => {
    setComparisonPage(1);
  }, [activeComparisons.length, comparisonPageSize]);

  return (
    <>
      <div className="container-fluid px-0">
        {/* Statistics Hero */}
        <section className="bb-tx-hero mb-4">
          <div className="bb-tx-heading">
            <span className="bb-tx-eyebrow">BUDGETBEE / STATISTICS</span>

            <h1 className="bb-tx-title mb-2">Statistics</h1>

            <p className="bb-tx-description mb-0">
              A clearer view of your balances, cash flow and spending.
            </p>
          </div>

          <div className="bb-tx-hero-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={loadAll}
              disabled={loading}
            >
              ↻ Refresh
            </button>

            <button
              type="button"
              className="btn-gold"
              onClick={() => exportFile("PDF")}
            >
              Export Report
            </button>
          </div>
        </section>

        {/* Statistics Filters and Tabs */}
        <div className="row g-3 p-2">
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
            <div
              className="bb-pf-feedback bb-pf-feedback-error mb-3"
              role="alert"
            >
              {error}
            </div>
          )}

          {loading && (
            <div className="st-loading mb-3">Updating financial analytics…</div>
          )}
        </div>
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
              <CurrencyBalanceChart accounts={accounts} loading={loading} />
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
                      <span className="fr-pill-tag fr-tag-income">
                        ACCOUNTS
                      </span>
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
                            : fmt(
                                balance.totalBalance ?? overview.totalBalance,
                              )}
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
            </div>
          </>
        )}
        {showCash && (
          <div className="row g-3 mb-3">
            <div className="col-12 col-lg-6">
              <TrendChart
                title="Cash-flow trend"
                rows={cashTrend}
                valueKey="netCashFlow"
                labelKey="periodLabel"
                currency={currency}
              />
            </div>

            <div className="col-12 col-lg-6">
              {/* INCOME VS EXPENSES */}
              <section className="bb-panel  bb-ledger-panel h-100">
                {/* HEADER */}
                <div className="bb-panel-heading">
                  <div>
                    <span className="bb-panel-eyebrow">
                      FINANCIAL COMPARISON
                    </span>

                    <h2 className="bb-panel-title mb-1">Income vs Expenses</h2>

                    <p className="bb-panel-subtitle mb-0">
                      Compare your financial activity across periods
                    </p>
                  </div>

                  <span className="bb-total-records">
                    {activeComparisons.length} periods
                  </span>
                </div>

                {activeComparisons.length > 0 ? (
                  <>
                    {/* DESKTOP / TABLET TABLE */}
                    <div className="bb-table-scroll bb-comparison-table-scroll d-none d-md-block">
                      <table className="bb-ledger-table">
                        <thead>
                          <tr>
                            <th>PERIOD</th>
                            <th>FINANCIAL BREAKDOWN</th>
                            <th className="text-end">INCOME</th>
                            <th className="text-end">EXPENSES</th>
                            <th className="text-end">NET CASH FLOW</th>
                          </tr>
                        </thead>

                        <tbody>
                          {paginatedComparisons.map((r, i) => {
                            const inc = Number(r.income || 0);
                            const exp = Number(r.expense || 0);

                            const max = Math.max(inc, exp, 1);
                            const net = inc - exp;
                            const total = inc + exp;

                            const incomeWidth = (inc / max) * 100;
                            const expenseWidth = (exp / max) * 100;

                            const incomePercent = total
                              ? ((inc / total) * 100).toFixed(1)
                              : "0.0";

                            const expensePercent = total
                              ? ((exp / total) * 100).toFixed(1)
                              : "0.0";

                            return (
                              <tr key={r.period || i}>
                                {/* PERIOD */}
                                <td>
                                  <div className="bb-transaction-cell">
                                    <span
                                      className="bb-transaction-category-icon"
                                      style={{
                                        "--category-color": "#fbbf24",
                                      }}
                                    >
                                      <CalendarDays size={18} strokeWidth={2} />
                                    </span>

                                    <div className="bb-transaction-copy">
                                      <strong>
                                        {r.periodLabel || r.period}
                                      </strong>
                                      <span>Financial period</span>
                                    </div>
                                  </div>
                                </td>

                                {/* FINANCIAL BREAKDOWN */}
                                <td>
                                  <div className="bb-comparison-bars">
                                    <div className="bb-comparison-bar-item">
                                      <div className="bb-comparison-bar-meta">
                                        <span className="d-inline-flex align-items-center gap-2">
                                          <TrendingUp
                                            size={15}
                                            className="bb-income-icon"
                                          />
                                          Income
                                        </span>
                                        <small>{incomePercent}%</small>
                                      </div>

                                      <div className="bb-comparison-track">
                                        <div
                                          className="bb-comparison-fill bb-comparison-income-fill"
                                          style={{
                                            width: `${incomeWidth}%`,
                                          }}
                                        />
                                      </div>
                                    </div>

                                    <div className="bb-comparison-bar-item">
                                      <div className="bb-comparison-bar-meta">
                                        <span className="d-inline-flex align-items-center gap-2">
                                          <TrendingDown
                                            size={15}
                                            className="bb-expense-icon"
                                          />
                                          Expenses
                                        </span>
                                        <small>{expensePercent}%</small>
                                      </div>

                                      <div className="bb-comparison-track">
                                        <div
                                          className="bb-comparison-fill bb-comparison-expense-fill"
                                          style={{
                                            width: `${expenseWidth}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* INCOME */}
                                <td className="text-end">
                                  <strong className="bb-amt-in">
                                    {money(inc, currency)}
                                  </strong>
                                </td>

                                {/* EXPENSE */}
                                <td className="text-end">
                                  <strong className="bb-amt-out">
                                    {money(exp, currency)}
                                  </strong>
                                </td>

                                {/* NET CASH FLOW */}
                                <td className="text-end">
                                  <div className="bb-comparison-net">
                                    <strong
                                      className={
                                        net >= 0 ? "bb-amt-in" : "bb-amt-out"
                                      }
                                    >
                                      {net > 0 ? "+" : ""}
                                      {money(net, currency)}
                                    </strong>

                                    <span
                                      className={`fr-pill-tag ${
                                        net > 0
                                          ? "fr-tag-income"
                                          : net < 0
                                            ? "fr-tag-expense"
                                            : "fr-tag-budget"
                                      }`}
                                    >
                                      {net > 0
                                        ? "SURPLUS"
                                        : net < 0
                                          ? "DEFICIT"
                                          : "BALANCED"}
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* MOBILE COMPARISON CARDS */}
                    <div className="bb-mobile-transactions d-md-none">
                      {paginatedComparisons.map((r, i) => {
                        const inc = Number(r.income || 0);
                        const exp = Number(r.expense || 0);

                        const max = Math.max(inc, exp, 1);
                        const net = inc - exp;
                        const total = inc + exp;

                        const incomeWidth = (inc / max) * 100;
                        const expenseWidth = (exp / max) * 100;

                        const incomePercent = total
                          ? ((inc / total) * 100).toFixed(1)
                          : "0.0";

                        const expensePercent = total
                          ? ((exp / total) * 100).toFixed(1)
                          : "0.0";

                        return (
                          <article
                            className="bb-mobile-tx-card"
                            key={r.period || i}
                          >
                            {/* CARD HEADER */}
                            <div className="bb-mobile-tx-main">
                              <span
                                className="bb-transaction-category-icon"
                                style={{
                                  "--category-color": "#fbbf24",
                                }}
                              >
                                <i className="bi bi-calendar3" />
                              </span>

                              <div className="bb-transaction-copy">
                                <strong>{r.periodLabel || r.period}</strong>
                                <span>Financial period</span>
                              </div>

                              <span
                                className={`fr-pill-tag ${
                                  net >= 0 ? "fr-tag-income" : "fr-tag-expense"
                                }`}
                              >
                                {net >= 0 ? "SURPLUS" : "DEFICIT"}
                              </span>
                            </div>

                            {/* FINANCIAL BREAKDOWN */}
                            <div className="bb-comparison-mobile-bars">
                              <div className="bb-comparison-bar-item">
                                <div className="bb-comparison-bar-meta">
                                  <span className="d-inline-flex align-items-center gap-2">
                                    <TrendingUp
                                      size={15}
                                      className="bb-income-icon"
                                    />
                                    Income
                                  </span>
                                  <small>{incomePercent}%</small>
                                </div>

                                <div className="bb-comparison-track">
                                  <div
                                    className="bb-comparison-fill bb-comparison-income-fill"
                                    style={{
                                      width: `${incomeWidth}%`,
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="bb-comparison-bar-item">
                                <div className="bb-comparison-bar-meta">
                                  <span className="d-inline-flex align-items-center gap-2">
                                    <TrendingDown
                                      size={15}
                                      className="bb-expense-icon"
                                    />
                                    Expenses
                                  </span>
                                  <small>{expensePercent}%</small>
                                </div>

                                <div className="bb-comparison-track">
                                  <div
                                    className="bb-comparison-fill bb-comparison-expense-fill"
                                    style={{
                                      width: `${expenseWidth}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* AMOUNTS */}
                            <div className="bb-comparison-mobile-amounts">
                              <div>
                                <span>Income</span>
                                <strong className="bb-amt-in">
                                  {money(inc, currency)}
                                </strong>
                              </div>

                              <div>
                                <span>Expenses</span>
                                <strong className="bb-amt-out">
                                  {money(exp, currency)}
                                </strong>
                              </div>
                            </div>

                            {/* NET */}
                            <div className="bb-mobile-tx-bottom">
                              <span>Net cash flow</span>

                              <strong
                                className={
                                  net >= 0 ? "bb-amt-in" : "bb-amt-out"
                                }
                              >
                                {net > 0 ? "+" : ""}
                                {money(net, currency)}
                              </strong>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* FOOTER / PAGINATION */}
                    <div className="d-flex flex-wrap bb-comparison-footer align-items-center justify-content-between gap-2 pt-3 mt-3 border-top border-secondary border-opacity-25">
                      <span className="fr-caption">
                        Showing{" "}
                        <strong>
                          {comparisonStart + 1}–
                          {Math.min(
                            comparisonStart + comparisonPageSize,
                            activeComparisons.length,
                          )}
                        </strong>{" "}
                        of <strong>{activeComparisons.length}</strong> periods
                      </span>

                      <div className="d-flex flex-wrap align-items-center gap-1">
                        <label className="fr-caption d-flex align-items-center gap-2">
                          Rows
                          <select
                            className="bb-pill"
                            value={comparisonPageSize}
                            onChange={(e) => {
                              setComparisonPageSize(Number(e.target.value));
                              setComparisonPage(1);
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
                          className="bb-pill"
                          disabled={safeComparisonPage <= 1}
                          onClick={() =>
                            setComparisonPage((p) => Math.max(1, p - 1))
                          }
                        >
                          Prev
                        </button>

                        <span className="fr-caption px-2">
                          {safeComparisonPage} / {comparisonTotalPages}
                        </span>

                        <button
                          type="button"
                          className="bb-pill"
                          disabled={safeComparisonPage >= comparisonTotalPages}
                          onClick={() =>
                            setComparisonPage((p) =>
                              Math.min(comparisonTotalPages, p + 1),
                            )
                          }
                        >
                          Next
                        </button>
                      </div>
                    </div>

                    {/* LEGEND */}
                    <div className="bb-comparison-legend">
                      <span className="d-inline-flex align-items-center gap-2">
                        <TrendingUp size={15} className="bb-income-icon" />
                        Income
                      </span>

                      <span className="d-inline-flex align-items-center gap-2">
                        <TrendingDown size={15} className="bb-expense-icon" />
                        Expenses
                      </span>
                    </div>
                  </>
                ) : (
                  /* EMPTY STATE */
                  <div className="bb-empty-state">
                    <span className="bb-empty-icon">⌕</span>

                    <strong>No comparison data available</strong>

                    <span>
                      Income and expense comparisons will appear here once
                      transactions are recorded.
                    </span>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {showSpending && (
          <div className="row g-3 mb-3">
            <div className="col-12 col-lg-6">
              <PieChart rows={categoryRows} currency={currency} />
            </div>
            <div className="col-12 col-lg-6">
              <TrendChart
                title="Spending trend"
                rows={spendingTrend}
                valueKey="amount"
                labelKey="label"
                currency={currency}
              />
            </div>
          </div>
        )}

        {activeTab === "Reports" && (
          <>
            <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-3">
              <div className="col">
                <MetricCard
                  label="Total income"
                  value={fmt(cash.totalIncome)}
                  tone="st-positive"
                />
              </div>
              <div className="col">
                <MetricCard
                  label="Total expenses"
                  value={fmt(cash.totalExpense)}
                  tone="st-negative"
                />
              </div>
              <div className="col">
                <MetricCard
                  label="Average daily spending"
                  value={fmt(spending.averageDailySpending)}
                />
              </div>
              <div className="col">
                <MetricCard
                  label="Savings rate"
                  value={`${Number(cash.savingsRate || 0).toFixed(1)}%`}
                />
              </div>
            </div>

            <section className="st-panel fr-box-acc st-period-comparison mb-3">
              <div className="st-panel-heading st-period-comparison-heading">
                <div>
                  <h3>Period Comparison</h3>
                  <p className="st-comparison-subtitle mb-0">
                    Financial performance across selected periods
                  </p>
                </div>

                <span className="fr-pill-tag fr-tag-budget">
                  {comparisons.length} PERIODS
                </span>
              </div>

              <div className="st-period-comparison-scroll">
                <table className="table st-ledger-table st-period-table mb-0">
                  <thead>
                    <tr>
                      <th>PERIOD</th>
                      <th className="text-end">INCOME</th>
                      <th className="text-end">EXPENSES</th>
                      <th className="text-end">NET CASH FLOW</th>
                      <th className="text-center">STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {comparisons
                      .filter((r) => {
                        const income = Number(r.income || 0);
                        const expense = Number(r.expense || 0);

                        // Hide periods with no financial activity
                        return income !== 0 || expense !== 0;
                      })
                      .map((r, i) => {
                        const income = Number(r.income || 0);
                        const expense = Number(r.expense || 0);
                        const net = Number(r.netCashFlow ?? income - expense);

                        return (
                          <tr key={r.period || i}>
                            <td>
                              <div className="st-period-name">
                                <span className="st-period-icon">
                                  <CalendarDays size={16} />
                                </span>

                                <div>
                                  <strong>{r.periodLabel || r.period}</strong>
                                  <small>Financial period</small>
                                </div>
                              </div>
                            </td>

                            <td className="text-end">
                              <strong className="st-period-income">
                                {fmt(income)}
                              </strong>
                            </td>

                            <td className="text-end">
                              <strong className="st-period-expense">
                                {fmt(expense)}
                              </strong>
                            </td>

                            <td className="text-end">
                              <strong
                                className={
                                  net > 0
                                    ? "st-period-income"
                                    : net < 0
                                      ? "st-period-expense"
                                      : "st-period-neutral"
                                }
                              >
                                {net > 0 ? "+" : ""}
                                {fmt(net)}
                              </strong>
                            </td>

                            <td className="text-center">
                              <span
                                className={`st-period-status ${
                                  net > 0
                                    ? "surplus"
                                    : net < 0
                                      ? "deficit"
                                      : "balanced"
                                }`}
                              >
                                {net > 0
                                  ? "SURPLUS"
                                  : net < 0
                                    ? "DEFICIT"
                                    : "BALANCED"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}

                    {!comparisons.some(
                      (r) =>
                        Number(r.income || 0) !== 0 ||
                        Number(r.expense || 0) !== 0,
                    ) && (
                      <tr>
                        <td colSpan="5" className="text-center py-5">
                          No comparison data available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="st-period-comparison-footer">
                <span>
                  Showing <strong>{comparisons.length}</strong> financial
                  periods
                </span>

                <div className="st-period-legend">
                  <span>
                    <i className="income-dot" /> Income
                  </span>
                  <span>
                    <i className="expense-dot" /> Expenses
                  </span>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === "Assets" && (
          <>
            <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-2">
              <div className="col">
                <MetricCard
                  label="Total assets"
                  value={fmt(assets.totalAssets)}
                  note="Owned financial balances"
                  tone="st-positive"
                />
              </div>
              <div className="col">
                <MetricCard
                  label="Total liabilities"
                  value="Not tracked"
                  note="Liability accounts are not modeled"
                  tone="st-negative"
                />
              </div>
              <div className="col">
                <MetricCard
                  label="Net worth"
                  value="Unavailable"
                  note="Requires liability tracking"
                  tone="st-gold"
                />
              </div>
              <div className="col">
                <MetricCard
                  label="Accounts included"
                  value={String(assets.accountCount ?? accounts.length)}
                />
              </div>
            </div>
            <p className="fr-caption mb-3">
              Account balances are shown as assets only. Net worth is not
              calculated because liabilities are not represented in the current
              account model.
            </p>
          </>
        )}

        {(activeTab === "Overview" || activeTab === "Reports") && (
          <div className="fr-box-acc p-3 mb-3">
            <div className="row g-3 align-items-md-center justify-content-between">
              <div className="col-12 col-md">
                <h3 className="h6 mb-1">All records</h3>
                <p className="fr-caption mb-0">
                  Search and filter the underlying transaction ledger.
                </p>
              </div>
              <div className="col-12 col-md-auto d-flex flex-column flex-sm-row gap-2">
                <input
                  className="form-control bb-input"
                  placeholder="Search descriptions…"
                  value={filters.keyword}
                  onChange={(e) =>
                    setFilters((p) => ({
                      ...p,
                      keyword: e.target.value,
                      page: 0,
                    }))
                  }
                />
                <select
                  className="form-select bb-select"
                  value={filters.category}
                  onChange={(e) =>
                    setFilters((p) => ({
                      ...p,
                      category: e.target.value,
                      page: 0,
                    }))
                  }
                >
                  <option value="">All categories</option>
                  {categoryRows.map((c, i) => (
                    <option key={c.category || i} value={c.category}>
                      {c.categoryName || c.category}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-gold text-nowrap"
                  onClick={loadAll}
                >
                  Search
                </button>
              </div>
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
          <div className="mt-3">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setActiveTab("Reports")}
            >
              View detailed ledger and reports →
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default StatisticsPage;
