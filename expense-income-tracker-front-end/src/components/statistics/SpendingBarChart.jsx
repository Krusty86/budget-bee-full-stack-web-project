
import React, { useMemo, useState } from "react";

const money = (value, currency) =>
  `${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;

const getRowDate = (row) => {
  const value =
    row.date ||
    row.transactionDate ||
    row.period ||
    row.periodLabel ||
    row.label ||
    row.dateLabel;

  if (!value) return null;

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (match) {
    return new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
    );
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getAmount = (row) =>
  Number(
    row.amount ??
      row.totalExpense ??
      row.expense ??
      row.value ??
      0
  );

const dateKeyOf = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const getWeekStart = (date) => {
  const result = new Date(date);
  const day = (result.getDay() + 6) % 7;

  result.setDate(result.getDate() - day);
  result.setHours(0, 0, 0, 0);

  return result;
};

const formatDate = (date, mode) => {
  if (mode === "DAILY") {
    return date.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
    });
  }

  if (mode === "WEEKLY") {
    return date.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
    });
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
  });
};

const SpendingBarChart = ({
  rows = [],
  currency = "MMK",
  startDate,
  endDate,
}) => {
  const [groupBy, setGroupBy] = useState("DAILY");

  const chartData = useMemo(() => {
    const grouped = new Map();

    rows.forEach((row) => {
      const date = getRowDate(row);
      const amount = getAmount(row);

      if (!date || !Number.isFinite(amount)) return;

      const dateKey = dateKeyOf(date);

      if (startDate && dateKey < startDate) return;
      if (endDate && dateKey > endDate) return;

      let bucketDate = new Date(date);

      if (groupBy === "WEEKLY") {
        bucketDate = getWeekStart(date);
      } else if (groupBy === "MONTHLY") {
        bucketDate = new Date(
          date.getFullYear(),
          date.getMonth(),
          1
        );
      }

      const key =
        groupBy === "DAILY"
          ? dateKey
          : groupBy === "WEEKLY"
            ? dateKeyOf(bucketDate)
            : `${bucketDate.getFullYear()}-${String(
                bucketDate.getMonth() + 1
              ).padStart(2, "0")}`;

      const existing = grouped.get(key);

      if (existing) {
        existing.amount += amount;
      } else {
        grouped.set(key, {
          key,
          date: bucketDate,
          amount,
          label: formatDate(bucketDate, groupBy),
        });
      }
    });

    return Array.from(grouped.values()).sort(
      (a, b) => a.date - b.date
    );
  }, [rows, groupBy, startDate, endDate]);

  const maxAmount = Math.max(
    ...chartData.map((item) => item.amount),
    1
  );

  return (
    <section className="st-panel fr-box-acc st-spending-bar-panel">

      {/* HEADER */}
      <div className="st-panel-heading st-spending-bar-heading">
        <div>
          <h3>Spending Trend</h3>
          <p className="st-comparison-subtitle mb-0">
            Expense activity across selected dates
          </p>
        </div>

        <select
          className="st-spending-group-select"
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value)}
          aria-label="Group spending by"
        >
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly</option>
          <option value="MONTHLY">Monthly</option>
        </select>
      </div>

      {/* COMPACT BAR CHART */}
      {chartData.length > 0 && (
        <div className="st-spending-chart-scroll">
          <div
            className="st-spending-chart"
            style={{
              gridTemplateColumns: `repeat(${chartData.length}, minmax(0, 1fr))`,
            }}
          >
            {chartData.map((item) => {
              const height = (item.amount / maxAmount) * 100;

              return (
                <div
                  className="st-spending-bar-column"
                  key={item.key}
                  title={`${item.label}: ${money(item.amount, currency)}`}
                >
                  <div className="st-spending-bar-track">
                    <div
                      className="st-spending-bar"
                      style={{
                        height: `${
                          item.amount > 0
                            ? Math.max(height, 2)
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <span className="st-spending-bar-label">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default SpendingBarChart;
