
import React, { useMemo, useState } from "react";

export default function TrendChart({
  title,
  rows = [],

  // Backward compatibility
  valueKey = "value",
  labelKey = "label",

  // Multiple series
  series,

  // Display settings
  currency = "MMK",
  maxPoints = 14,
  height = 260,
  showMarkers = true,
  showArea = false,
  showZeroLine = true,
  showLegend = true,

  // Optional custom formatter
  valueFormatter,

  // Optional chart colors
  gridColor = "rgba(255,255,255,0.08)",
}) {
  const [activePoint, setActivePoint] = useState(null);

  const chartWidth = 1000;
  const chartHeight = 320;

  const padding = {
    top: 25,
    right: 25,
    bottom: 35,
    left: 25,
  };

  // Default to the original single-series behavior
  const chartSeries = useMemo(() => {
    if (series?.length) return series;

    return [
      {
        key: valueKey,
        label: title || valueKey,
        color: "#a78bfa",
        fill: true,
      },
    ];
  }, [series, valueKey, title]);

  // Latest records
  const points = useMemo(
    () => rows.slice(-maxPoints),
    [rows, maxPoints]
  );

  const plotWidth =
    chartWidth - padding.left - padding.right;

  const plotHeight =
    chartHeight - padding.top - padding.bottom;

  // Safe number conversion
  const getValue = (row, key) => {
    const value = Number(row?.[key] ?? 0);
    return Number.isFinite(value) ? value : 0;
  };

  // Calculate chart scale across every series
  const bounds = useMemo(() => {
    const values = points.flatMap((point) =>
      chartSeries.map((item) => getValue(point, item.key))
    );

    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);

    // Avoid division by zero when every value is zero
    const range = max - min || 1;
    const paddingValue = range * 0.08;

    return {
      min: min < 0 ? min - paddingValue : 0,
      max: max > 0 ? max + paddingValue : 0,
    };
  }, [points, chartSeries]);

  const range = bounds.max - bounds.min || 1;

  // Convert data values to SVG coordinates
  const getX = (index) => {
    if (points.length <= 1) {
      return padding.left + plotWidth / 2;
    }

    return (
      padding.left +
      (index / (points.length - 1)) * plotWidth
    );
  };

  const getY = (value) => {
    return (
      padding.top +
      ((bounds.max - value) / range) * plotHeight
    );
  };

  const zeroY = getY(0);

  // Build chart paths for every series
  const chartData = useMemo(() => {
    return chartSeries.map((item) => {
      const coordinates = points.map((point, index) => ({
        x: getX(index),
        y: getY(getValue(point, item.key)),
        value: getValue(point, item.key),
        label:
          point[labelKey] ??
          point.period ??
          `Point ${index + 1}`,
        index,
        seriesKey: item.key,
        seriesLabel: item.label || item.key,
        color: item.color || "#a78bfa",
      }));

      const linePath = coordinates
        .map(
          (point, index) =>
            `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" ");

      const areaPath =
        coordinates.length > 0
          ? `${linePath} L ${coordinates.at(-1).x} ${zeroY} L ${coordinates[0].x} ${zeroY} Z`
          : "";

      return {
        ...item,
        color: item.color || "#a78bfa",
        coordinates,
        linePath,
        areaPath,
      };
    });
  }, [chartSeries, points, labelKey, zeroY, plotWidth, plotHeight, range]);

  // Y-axis grid positions
  const gridLines = [0, 1, 2, 3, 4].map((index) => {
    const value =
      bounds.max - (range * index) / 4;

    return {
      value,
      y: getY(value),
    };
  });

  // Value formatting
  const formatValue = (value) => {
    if (valueFormatter) {
      return valueFormatter(value);
    }

    try {
      return new Intl.NumberFormat(undefined, {
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      }).format(value) + (currency ? ` ${currency}` : "");
    } catch {
      return `${value} ${currency}`;
    }
  };

  const activeLabel = activePoint?.label;

  
return (
  <section className="st-panel fr-box-acc trend-chart">
    {/* HEADER */}
    <div className="st-panel-heading">
      <div>
        <h3>{title}</h3>
        {currency && (
          <span className="fr-caption">
            Values in {currency}
          </span>
        )}
      </div>
    </div>

    {points.length > 0 ? (
      <>
        {/* LEGEND */}
        {showLegend && chartSeries.length > 0 && (
          <div className="tc-legend">
            {chartSeries.map((item) => (
              <div className="tc-legend-item" key={item.key}>
                <span
                  className="tc-legend-dot"
                  style={{
                    backgroundColor: item.color || "#a78bfa",
                  }}
                />
                <span>{item.label || item.key}</span>
              </div>
            ))}
          </div>
        )}

        {/* CHART */}
        <div className="tc-chart-container" style={{ height }}>
          <svg
            className="st-line-chart tc-svg"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`${title} chart`}
          >
            {/* GRID */}
            {[0.25, 0.5, 0.75].map((ratio) => {
              const y =
                chartHeight -
                padding.bottom -
                ratio * plotHeight;

              return (
                <line
                  key={ratio}
                  x1={padding.left}
                  y1={y}
                  x2={chartWidth - padding.right}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
              );
            })}

            {/* ZERO BASELINE */}
            {showZeroLine && (
              <line
                x1={padding.left}
                y1={zeroY}
                x2={chartWidth - padding.right}
                y2={zeroY}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1"
                strokeDasharray="4 5"
              />
            )}

            {/* AREA FILLS */}
            {chartData.map((item) => {
              const shouldFill = item.fill ?? showArea;

              if (!shouldFill || !item.areaPath) return null;

              return (
                <path
                  key={`area-${item.key}`}
                  d={item.areaPath}
                  fill={item.color}
                  opacity={item.fillOpacity ?? 0.08}
                />
              );
            })}

            {/* LINES */}
            {chartData.map((item) => (
              <path
                key={`line-${item.key}`}
                d={item.linePath}
                fill="none"
                stroke={item.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}

            {/* DATA POINTS */}
            {showMarkers &&
              chartData.map((item) =>
                item.coordinates.map((point) => {
                  const isActive =
                    activePoint?.index === point.index &&
                    activePoint?.seriesKey === item.key;

                  return (
                    <g key={`${item.key}-${point.index}`}>
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="12"
                        fill="transparent"
                        tabIndex={0}
                        role="button"
                        aria-label={`${point.label}, ${item.label || item.key}: ${formatValue(point.value)}`}
                        onMouseEnter={() => setActivePoint(point)}
                        onMouseLeave={() => setActivePoint(null)}
                        onFocus={() => setActivePoint(point)}
                        onBlur={() => setActivePoint(null)}
                      />

                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={isActive ? 5 : 3.5}
                        fill={item.color}
                        stroke="#111827"
                        strokeWidth="1.5"
                        pointerEvents="none"
                      />
                    </g>
                  );
                })
              )}
          </svg>

          {/* TOOLTIP */}
          {activePoint && (
            <div
              className="tc-tooltip"
              style={{
                left: `${(activePoint.x / chartWidth) * 100}%`,
                top: `${(activePoint.y / chartHeight) * 100}%`,
                "--tc-tooltip-color": activePoint.color,
              }}
            >
              <div className="tc-tooltip-date">
                {activeLabel}
              </div>

              <div className="tc-tooltip-row">
                <span
                  className="tc-legend-dot"
                  style={{
                    backgroundColor: activePoint.color,
                  }}
                />
                <span>{activePoint.seriesLabel}</span>
              </div>

              <strong>
                {formatValue(activePoint.value)}
              </strong>
            </div>
          )}
        </div>

       
{/* X-AXIS LABELS */}
<div className="tc-axis-labels">
  {points.map((point, index) => {
    const maxLabels = 6;

    const showLabel =
      points.length <= maxLabels ||
      index === 0 ||
      index === points.length - 1 ||
      index % Math.ceil((points.length - 1) / (maxLabels - 1)) === 0;

    return (
      <span
        key={index}
        className={!showLabel ? "tc-label-hidden" : ""}
      >
        {showLabel
          ? point[labelKey] ??
            point.period ??
            `Point ${index + 1}`
          : ""}
      </span>
    );
  })}
</div>

      </>
    ) : (
      <div className="st-empty">
        No trend data for this period yet.
      </div>
    )}
  </section>
);

}
