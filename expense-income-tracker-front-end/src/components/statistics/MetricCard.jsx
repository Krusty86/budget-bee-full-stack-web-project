import React from "react";
export default function MetricCard({ label, value, note, tone = "" }) {
  return (
    <div className="st-metric fr-box-acc">
      <div className="st-metric-label">{label}</div>
      <div className={`st-metric-value ${tone}`}>{value}</div>
      {note && <div className="st-metric-note">{note}</div>}
    </div>
  );
}
