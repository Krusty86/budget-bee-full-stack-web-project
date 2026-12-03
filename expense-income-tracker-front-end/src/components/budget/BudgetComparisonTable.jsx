
import { useEffect, useMemo, useState } from "react";

import {
  Utensils,
  ShoppingBasket,
  Car,
  HeartPulse,
  House,
  Receipt,
  Clapperboard,
  CircleEllipsis,
  Wallet,
} from "lucide-react";
import '../../assets/css/BudgetPage.css'
const BUDGET_PAGE_SIZE = 5;

const CAT_META = {
  FOOD: {
    label: "Food",
    color: "#fbbf24",
    icon: Utensils,
  },
  GROCERIES: {
    label: "Groceries",
    color: "#34d399",
    icon: ShoppingBasket,
  },
  TRANSPORTATION: {
    label: "Transportation",
    color: "#38bdf8",
    icon: Car,
  },
  HEALTHCARE: {
    label: "Healthcare",
    color: "#f87171",
    icon: HeartPulse,
  },
  HOUSING: {
    label: "Housing",
    color: "#f59e0b",
    icon: House,
  },
  BILLPAYMENT: {
    label: "Bill Payment",
    color: "#fde68a",
    icon: Receipt,
  },
  ENTERTAINMENT: {
    label: "Entertainment",
    color: "#fb923c",
    icon: Clapperboard,
  },
  OVERALL: {
    label: "Overall",
    color: "#fbbf24",
    icon: Wallet,
  },
};

const formatNum = (val) => {
  const num = Number(val ?? 0);

  if (Number.isNaN(num)) return "0.00";

  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const BudgetComparisonTable = ({ budgets = [], summaries = {} }) => {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(
    1,
    Math.ceil(budgets.length / BUDGET_PAGE_SIZE)
  );

  useEffect(() => {
    setPage(1);
  }, [budgets.length]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedBudgets = useMemo(() => {
    const start = (page - 1) * BUDGET_PAGE_SIZE;

    return budgets.slice(start, start + BUDGET_PAGE_SIZE);
  }, [budgets, page]);

  if (!budgets.length) return null;

  const startIdx = (page - 1) * BUDGET_PAGE_SIZE;
  const endIdx = Math.min(startIdx + BUDGET_PAGE_SIZE, budgets.length);

  const getBudgetStatus = (b, isOver, isExpired) => {
    if (isOver) {
      return (
        <span className="fr-pill-tag fr-tag-expense">
          OVER BUDGET
        </span>
      );
    }

    if (isExpired) {
      return (
        <span className="fr-pill-tag fr-tag-budget">
          EXPIRED
        </span>
      );
    }

    if (b.active) {
      return (
        <span className="fr-pill-tag fr-tag-income">
          ACTIVE
        </span>
      );
    }

    return (
      <span className="fr-pill-tag fr-tag-budget">
        INACTIVE
      </span>
    );
  };

  const getBudgetData = (b) => {
    const sum = summaries[b.id];

    const target = Number(sum?.target ?? b.target ?? 0);
    const spent = Number(sum?.spent ?? 0);
    const remaining = Number(sum?.remaining ?? target - spent);

    const pct = Number(
      sum?.percentageUsed ??
        (target > 0 ? (spent / target) * 100 : 0)
    );

    const isOver = Boolean(
      sum?.isOverBudget ?? b.isOverBudget ?? spent > target
    );

    const isExpired = Boolean(sum?.isExpired);

    const catMeta = CAT_META[b.category] || {
      label: String(b.category || "Overall").replace(/_/g, " "),
      color: "#fbbf24",
      icon: CircleEllipsis,
    };

    return {
      target,
      spent,
      remaining,
      pct,
      isOver,
      isExpired,
      catMeta,
    };
  };

  return (
    <div className="row g-3">
      <div className="col-12">
        <section className="bb-panel bb-d-ledger-panel-st bb-budget-comparison-panel h-100">

          {/* Header - Same as LedgerTable */}
          <div className="bb-panel-heading">
            <div>
              <span className="bb-panel-eyebrow">
                BUDGET VS. ACTUAL
              </span>

              <h2 className="bb-panel-title mb-1">
                Budget Comparison Matrix
              </h2>

              <p className="bb-panel-subtitle mb-0">
                Side-by-side comparison of targets, actual spending,
                remaining balance, and dates
              </p>
            </div>

            <span className="bb-total-records">
              {budgets.length.toLocaleString()}{" "}
              {budgets.length === 1 ? "budget" : "budgets"}
            </span>
          </div>

          {/* Desktop / Tablet Table */}
          <div className="bb-d-table-scroll d-none d-md-block">
            <table className="bb-d-ledger-table">
              <thead>
                <tr>
                  <th>BUDGET</th>
                  <th>CATEGORY</th>
                  <th>PERIOD</th>
                  <th>WINDOW</th>
                  <th className="text-end">TARGET</th>
                  <th className="text-end">SPENT</th>
                  <th className="text-end">REMAINING</th>
                  <th className="text-end">% USED</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {paginatedBudgets.map((b) => {
                  const {
                    target,
                    spent,
                    remaining,
                    pct,
                    isOver,
                    isExpired,
                    catMeta,
                  } = getBudgetData(b);

                  const CategoryIcon = catMeta.icon;

                  return (
                    <tr key={b.id}>
                      <td>
                        <div className="bb-transaction-cell">
                          <span
                            className="bb-transaction-category-icon"
                            style={{
                              "--category-color": catMeta.color,
                            }}
                          >
                            <CategoryIcon
                              size={18}
                              strokeWidth={2}
                            />
                          </span>

                          <div className="bb-transaction-copy">
                            <strong>{b.name || "Untitled"}</strong>

                            <span>
                              {catMeta.label} · {b.currency || "MMK"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="fr-pill-tag fr-tag-budget">
                          {catMeta.label}
                        </span>
                      </td>

                      <td>
                        <span className="bb-acct-text">
                          {b.period || "—"}
                        </span>
                      </td>

                      <td>
                        <div className="bb-date-cell">
                          <strong>{b.startDate || "—"}</strong>
                          <span>to {b.endDate || "—"}</span>
                        </div>
                      </td>

                      <td className="text-end">
                        <span className="bb-amt-tr">
                          {formatNum(target)}
                        </span>
                      </td>

                      <td className="text-end">
                        <span className="bb-amt-out">
                          {formatNum(spent)}
                        </span>
                      </td>

                      <td className="text-end">
                        <span
                          className={
                            remaining < 0
                              ? "bb-amt-out"
                              : "bb-amt-in"
                          }
                        >
                          {formatNum(remaining)}
                        </span>
                      </td>

                      <td className="text-end">
                        <strong>{pct.toFixed(1)}%</strong>
                      </td>

                      <td>
                        {getBudgetStatus(b, isOver, isExpired)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Budget Cards */}
          <div className="bb-mobile-transactions d-md-none">
            {paginatedBudgets.map((b) => {
              const {
                target,
                spent,
                remaining,
                pct,
                isOver,
                isExpired,
                catMeta,
              } = getBudgetData(b);

              const CategoryIcon = catMeta.icon;

              return (
                <article
                  className="bb-mobile-tx-card"
                  key={b.id}
                >
                  <div className="bb-mobile-tx-main">
                    <span
                      className="bb-transaction-category-icon"
                      style={{
                        "--category-color": catMeta.color,
                      }}
                    >
                      <CategoryIcon
                        size={18}
                        strokeWidth={2}
                      />
                    </span>

                    <div className="bb-transaction-copy">
                      <strong>{b.name || "Untitled"}</strong>

                      <span>
                        {catMeta.label} · {b.period || "—"} (
                        {b.currency || "MMK"})
                      </span>
                    </div>

                    {getBudgetStatus(b, isOver, isExpired)}
                  </div>

                  <div className="bb-mobile-tx-bottom">
                    <span>
                      Target:{" "}
                      <strong className="bb-amt-tr">
                        {formatNum(target)}
                      </strong>
                      {" · "}
                      Spent:{" "}
                      <strong className="bb-amt-out">
                        {formatNum(spent)}
                      </strong>
                    </span>

                    <span
                      className={
                        remaining < 0
                          ? "bb-amt-out"
                          : "bb-amt-in"
                      }
                    >
                      {formatNum(remaining)} ({pct.toFixed(1)}%)
                    </span>
                  </div>

                  <div className="bb-mobile-tx-date">
                    {b.startDate || "—"} to {b.endDate || "—"}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Footer - Same structure as LedgerTable */}
          <div className="bb-ledger-footer">
            <span className="fr-caption">
              Showing {startIdx + 1}–{endIdx} of{" "}
              {budgets.length.toLocaleString()} budgets
            </span>

            <div className="bb-ledger-actions">
              <div className="bb-pagination">
                <button
                  type="button"
                  className="bb-pill"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((p) => Math.max(1, p - 1))
                  }
                >
                  Prev
                </button>

                <span className="fr-caption bb-page-indicator">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  className="bb-pill"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </div>

        </section>
      </div>
    </div>
  );
};

export default BudgetComparisonTable;
