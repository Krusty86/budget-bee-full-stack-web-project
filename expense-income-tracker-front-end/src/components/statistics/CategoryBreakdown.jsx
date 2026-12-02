import React from "react";
const money = (v, c = "MMK") =>
  `${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c}`;
export default function CategoryBreakdown({ rows = [], currency = "MMK" }) {
  const list = rows.slice(0, 8),
    max = Math.max(1, ...list.map((x) => Number(x.amount || x.total || 0)));
  return (
    <section className="st-panel fr-box-acc">
      <div className="st-panel-heading">
        <h3>Spending by category</h3>
      </div>
      {list.length ? (
        list.map((r, i) => {
          const val = Number(r.amount || r.total || 0);
          return (
            <div className="st-category-row" key={r.category || i}>
              <div className="st-category-meta">
                <span>{r.categoryName || r.category || "Uncategorized"}</span>
                <strong>{money(val, r.currency || currency)}</strong>
              </div>
              <div className="st-bar-track">
                <div
                  className="st-bar-fill"
                  style={{ width: `${Math.max(2, (val / max) * 100)}%` }}
                />
              </div>
            </div>
          );
        })
      ) : (
        <div className="st-empty">No spending categories to display.</div>
      )}
    </section>
  );
}
