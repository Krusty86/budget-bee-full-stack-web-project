import React from "react";
const TABS = [
  "Overview",
  "Balance",
  "Cash Flow",
  "Spending",
  "Reports",
  "Assets",
];
export default function StatisticsTabs({ activeTab, onChange }) {
  return (
    <nav className="st-tabs" aria-label="Statistics sections">
      {TABS.map((t) => (
        <button
          type="button"
          key={t}
          className={`st-tab ${activeTab === t ? "active" : ""}`}
          onClick={() => onChange(t)}
        >
          {t}
        </button>
      ))}
    </nav>
  );
}
