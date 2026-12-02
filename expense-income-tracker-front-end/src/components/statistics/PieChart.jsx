
import React, { useMemo } from "react";

const COLORS = [
  "#34d399",
  "#60a5fa",
  "#fbbf24",
  "#f87171",
  "#c084fc",
  "#fb923c",
  "#2dd4bf",
  "#a1a1aa",
];

const money = (value, currency = "MMK") =>
  `${Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })} ${currency}`;

export default function PieChart({
  rows = [],
  currency = "MMK",
}) {
  const categories = useMemo(
    () =>
      rows
        .map((row, index) => ({
          name:
            row.label ||
            row.categoryName ||
            row.category ||
            "Uncategorized",
          amount: Number(
            row.value ?? row.amount ?? row.total ?? 0
          ),
          currency: row.currency || currency,
          color: row.color || COLORS[index % COLORS.length],
          key: row.category || row.categoryName || row.label || index,
        }))
        .filter(
          (item) =>
            Number.isFinite(item.amount) && item.amount > 0
        )
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 8),
    [rows, currency]
  );

  const total = categories.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const segments = useMemo(() => {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return categories.map((item) => {
      const percentage = total > 0
        ? item.amount / total
        : 0;

      const length = percentage * circumference;

      const segment = {
        ...item,
        percent: percentage * 100,
        dashArray: `${length} ${circumference}`,
        dashOffset: -offset,
      };

      offset += length;
      return segment;
    });
  }, [categories, total]);

  return (
    <section className="fr-box st-panel st-pie-panel">
      <span className="fr-top-glow fr-glow-budget" />

      <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
        <div>
          <div className="fr-label">Spending</div>
          <div className="fr-subtag">
            Expense categories
          </div>
        </div>

        <span className="fr-pill-tag fr-tag-budget">
          CATEGORY
        </span>
      </div>

      {segments.length > 0 ? (
        <>
          <div className="sr-donut-box mb-3">
            <svg
              viewBox="0 0 150 150"
              className="sr-donut-svg"
              role="img"
              aria-label={`Spending by category. Total ${money(total, currency)}`}
            >
              <circle
                cx="75"
                cy="75"
                r="58"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="14"
              />

              {segments.map((segment) => (
                <circle
                  key={segment.key}
                  cx="75"
                  cy="75"
                  r="58"
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="14"
                  strokeDasharray={segment.dashArray}
                  strokeDashoffset={segment.dashOffset}
                  transform="rotate(-90 75 75)"
                >
                  <title>
                    {segment.name}: {money(segment.amount, segment.currency)}
                    {" "}({segment.percent.toFixed(1)}%)
                  </title>
                </circle>
              ))}
            </svg>

            <div className="sr-donut-center">
              <div className="fr-subtag mt-0">
                Total Spent
              </div>

              <div className="sr-donut-total">
                {Number(total).toLocaleString("en-US", {
                  maximumFractionDigits: 2,
                })}
              </div>

              <div className="fr-subtag mt-0">
                {currency}
              </div>
            </div>
          </div>

          <div className="d-flex flex-column gap-2">
            {segments.map((segment) => (
              <div
                key={segment.key}
                className="d-flex align-items-center justify-content-between gap-2"
              >
                <div className="d-flex align-items-center gap-2 text-truncate">
                  <span
                    className="sr-dot"
                    style={{ backgroundColor: segment.color }}
                  />

                  <span className="fr-caption text-truncate">
                    {segment.name}
                  </span>
                </div>

                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                  <span className="fr-subtag mt-0">
                    {segment.percent.toFixed(1)}%
                  </span>

                  <span className="fr-caption fw-semibold text-light">
                    {money(segment.amount, segment.currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="fr-subtag text-center py-4">
          No spending categories to display.
        </div>
      )}
    </section>
  );
}
