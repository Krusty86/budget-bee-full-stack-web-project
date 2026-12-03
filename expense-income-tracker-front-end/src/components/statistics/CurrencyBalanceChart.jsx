
import React, { useMemo } from "react";

const formatAmount = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function CurrencyBalanceChart({
  accounts = [],
  loading = false,
}) {
  const currencyData = useMemo(() => {
    const grouped = (Array.isArray(accounts) ? accounts : []).reduce(
      (acc, account) => {
        const currency = account.currency || "MMK";
        const amount = Number(account.balance ?? account.amount ?? 0);

        if (!Number.isFinite(amount)) return acc;

        if (!acc[currency]) {
          acc[currency] = {
            currency,
            total: 0,
            accountCount: 0,
          };
        }

        acc[currency].total += amount;
        acc[currency].accountCount += 1;

        return acc;
      },
      {},
    );

    return Object.values(grouped).sort(
      (a, b) => Math.abs(b.total) - Math.abs(a.total),
    );
  }, [accounts]);

  const maxBalance = Math.max(
    1,
    ...currencyData.map((item) => Math.abs(item.total)),
  );

  return (
    <section className="bb-panel bb-currency-chart h-100">
      {/* Header */}
      <div className="bb-panel-heading">
        <div>
          <span className="bb-panel-eyebrow">MULTI-CURRENCY OVERVIEW</span>
          <h2 className="bb-panel-title mb-1">
            Balance by Currency
          </h2>
          <p className="bb-panel-subtitle mb-0">
            Combined balances across accounts grouped by currency
          </p>
        </div>

        <span className="bb-total-records">
          {currencyData.length} currencies
        </span>
      </div>

      {/* Chart */}
      <div className="bb-currency-chart-body">
        {loading ? (
          <div className="bb-empty-state">
            <strong>Loading account balances...</strong>
          </div>
        ) : currencyData.length === 0 ? (
          <div className="bb-empty-state">
            <strong>No account balances available</strong>
            <span>
              Add a financial account to see its currency balance here.
            </span>
          </div>
        ) : (
          <>
            <div className="bb-currency-chart-list">
              {currencyData.map((item, index) => {
                const width =
                  (Math.abs(item.total) / maxBalance) * 100;

                return (
                  <div
                    className="bb-currency-chart-item"
                    key={item.currency}
                  >
                    {/* Currency information */}
                    <div className="bb-currency-chart-info">
                      <div className="bb-currency-chart-label">
                        <span className="bb-currency-chart-index">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <div>
                          <strong>{item.currency}</strong>
                          <span>
                            {item.accountCount}{" "}
                            {item.accountCount === 1
                              ? "account"
                              : "accounts"}
                          </span>
                        </div>
                      </div>

                      <strong className="bb-currency-chart-amount">
                        {formatAmount(item.total)} {item.currency}
                      </strong>
                    </div>

                    {/* Balance bar */}
                    <div className="bb-currency-chart-track">
                      <div
                        className="bb-currency-chart-fill"
                        style={{
                          width: `${width}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bb-currency-chart-footer">
              <span>
                <i className="bb-currency-chart-dot" />
                Account balances
              </span>

              <span>
                Different currencies are displayed separately
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
