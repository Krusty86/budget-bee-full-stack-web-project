import React from "react";
import "../../assets/css/BudgetPage.css";

const money = (value, currency = "MMK") =>
  `${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;

const getTypeMeta = (type) => {
  const normalized = String(type || "").toUpperCase();

  const types = {
    INCOME: {
      label: "Income",
      className: "fr-tag-income",
      sign: "+",
    },
    EXPENSE: {
      label: "Expense",
      className: "fr-tag-expense",
      sign: "-",
    },
    SUBSCRIPTION: {
      label: "Subscription",
      className: "fr-tag-expense",
      sign: "-",
    },
    TRANSFER: {
      label: "Transfer",
      className: "fr-tag-budget",
      sign: "",
    },
  };

  return (
    types[normalized] || {
      label: normalized || "Other",
      className: "fr-tag-budget",
      sign: "",
    }
  );
};

export default function LedgerChart({
  rows = [],
  loading,
  page = 0,
  size = 20,
  total = 0,
  onPageChange,
  onExport,
}) {
  const totalRecords = Number(total || 0);
  const startRecord = rows.length ? page * size + 1 : 0;
  const endRecord = Math.min((page + 1) * size, totalRecords);

  return (
    <div className="row g-3">
      <div className="col-12">
        <section className="bb-panel bb-ledger-panel-st h-100">

          {/* Header */}
          <div className="bb-panel-heading">
            <div>
              <span className="bb-panel-eyebrow">
                TRANSACTION HISTORY
              </span>

              <h2 className="bb-panel-title mb-1">
                Transaction Records
              </h2>

              <p className="bb-panel-subtitle mb-0">
                Detailed overview of your income, expenses, subscriptions
                and transfers
              </p>
            </div>

            <span className="bb-total-records">
              {totalRecords.toLocaleString()} records
            </span>
          </div>

          {/* Desktop / Tablet Table */}
          <div className="bb-table-scroll d-none d-md-block">
            <table className="bb-ledger-table">
              <thead>
                <tr>
                  <th>TRANSACTION</th>
                  <th>REFERENCE</th>
                  <th>DATE</th>
                  <th>TYPE</th>
                  <th>CATEGORY</th>
                  <th>ACCOUNT</th>
                  <th className="text-end">AMOUNT</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7">
                      <div className="bb-empty-state">
                        <strong>Loading transactions...</strong>
                        <span>
                          Please wait while your records are loading.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      <div className="bb-empty-state">
                        <span className="bb-empty-icon">⌕</span>
                        <strong>No transactions found</strong>
                        <span>
                          Try changing your filters or selected period.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((transaction, index) => {
                    const type = getTypeMeta(transaction.type);

                    const isIncome =
                      String(transaction.type).toUpperCase() === "INCOME";

                    const isExpense = [
                      "EXPENSE",
                      "SUBSCRIPTION",
                    ].includes(String(transaction.type).toUpperCase());

                    const category =
                      transaction.categoryName ||
                      transaction.category ||
                      "Uncategorized";

                    const title =
                      transaction.description ||
                      transaction.name ||
                      transaction.reference ||
                      "Transaction";

                    return (
                      <tr key={transaction.id ?? `${transaction.reference}-${index}`}>
                        <td>
                          <div className="bb-transaction-cell">
                            <span
                              className="bb-transaction-category-icon"
                              style={{
                                "--category-color": isIncome
                                  ? "#34d399"
                                  : isExpense
                                    ? "#f87171"
                                    : "#fbbf24",
                              }}
                            >
                              {isIncome ? "↙" : isExpense ? "↗" : "⇄"}
                            </span>

                            <div className="bb-transaction-copy">
                              <strong>{title}</strong>
                              <span>
                                {transaction.note ||
                                  transaction.description ||
                                  "No additional details"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="bb-acct-text">
                            {transaction.reference || "—"}
                          </span>
                        </td>

                        <td>
                          <div className="bb-date-cell">
                            <strong>{transaction.date || "—"}</strong>
                          </div>
                        </td>

                        <td>
                          <span className={`fr-pill-tag ${type.className}`}>
                            {type.label}
                          </span>
                        </td>

                        <td>
                          <span className="bb-acct-text">
                            {category}
                          </span>
                        </td>

                        <td>
                          <span className="bb-acct-text">
                            {transaction.accountName ||
                              transaction.account?.name ||
                              transaction.account ||
                              "—"}
                          </span>
                        </td>

                        <td className="text-end">
                          <strong
                            className={
                              isIncome
                                ? "bb-amt-in"
                                : isExpense
                                  ? "bb-amt-out"
                                  : "bb-amt-tr"
                            }
                          >
                            {type.sign}
                            {money(
                              transaction.amount,
                              transaction.currency
                            )}
                          </strong>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Transaction Cards */}
          <div className="bb-mobile-transactions d-md-none">
            {loading ? (
              <div className="bb-empty-state">
                <strong>Loading transactions...</strong>
              </div>
            ) : rows.length === 0 ? (
              <div className="bb-empty-state">
                <span className="bb-empty-icon">⌕</span>
                <strong>No transactions found</strong>
                <span>
                  Try changing your filters or selected period.
                </span>
              </div>
            ) : (
              rows.map((transaction, index) => {
                const type = getTypeMeta(transaction.type);

                const normalizedType = String(
                  transaction.type || ""
                ).toUpperCase();

                const isIncome = normalizedType === "INCOME";

                const isExpense = [
                  "EXPENSE",
                  "SUBSCRIPTION",
                ].includes(normalizedType);

                const title =
                  transaction.description ||
                  transaction.name ||
                  transaction.reference ||
                  "Transaction";

                return (
                  <article
                    className="bb-mobile-tx-card"
                    key={transaction.id ?? `${transaction.reference}-${index}`}
                  >
                    <div className="bb-mobile-tx-main">
                      <span
                        className="bb-transaction-category-icon"
                        style={{
                          "--category-color": isIncome
                            ? "#34d399"
                            : isExpense
                              ? "#f87171"
                              : "#fbbf24",
                        }}
                      >
                        {isIncome ? "↙" : isExpense ? "↗" : "⇄"}
                      </span>

                      <div className="bb-transaction-copy">
                        <strong>{title}</strong>
                        <span>
                          {transaction.categoryName ||
                            transaction.category ||
                            "Uncategorized"}
                        </span>
                      </div>

                      <span className={`fr-pill-tag ${type.className}`}>
                        {type.label}
                      </span>
                    </div>

                    <div className="bb-mobile-tx-bottom">
                      <strong
                        className={
                          isIncome
                            ? "bb-amt-in"
                            : isExpense
                              ? "bb-amt-out"
                              : "bb-amt-tr"
                        }
                      >
                        {type.sign}
                        {money(
                          transaction.amount,
                          transaction.currency
                        )}
                      </strong>

                      <span className="bb-acct-text">
                        {transaction.date || "—"}
                      </span>
                    </div>

                    <div className="bb-mobile-tx-date">
                      Ref: {transaction.reference || "—"}
                      {" · "}
                      Account: {
                        transaction.accountName ||
                        transaction.account?.name ||
                        transaction.account ||
                        "—"
                      }
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="bb-ledger-footer">
            <span className="fr-caption">
              Showing {startRecord}–{endRecord} of{" "}
              {totalRecords.toLocaleString()} transactions
            </span>

            <div className="bb-ledger-actions">

              {/* Export */}
              <div className="bb-export-actions">
                <button
                  type="button"
                  className="bb-pill"
                  onClick={() => onExport?.("PDF")}
                  disabled={loading || !rows.length}
                >
                  Export PDF
                </button>

                <button
                  type="button"
                  className="bb-pill"
                  onClick={() => onExport?.("EXCEL")}
                  disabled={loading || !rows.length}
                >
                  Export Excel
                </button>
              </div>

              {/* Pagination */}
              <div className="bb-pagination">
                <button
                  type="button"
                  className="bb-pill"
                  disabled={page <= 0 || loading}
                  onClick={() => onPageChange?.(page - 1)}
                >
                  Prev
                </button>

                <span className="fr-caption bb-page-indicator">
                  Page {page + 1}
                </span>

                <button
                  type="button"
                  className="bb-pill"
                  disabled={rows.length < size || loading}
                  onClick={() => onPageChange?.(page + 1)}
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
}
