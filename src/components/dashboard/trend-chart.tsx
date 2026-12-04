"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A small time chart in plain SVG: bars (one series) or lines (a few series), one ETB axis.
 * Hover / tap shows every value of that period; a table view is one click away.
 */

export interface ChartSeries {
  key: string;
  name: string;
  /** Categorical slot colour (validated: blue, orange, aqua) */
  color: string;
  values: number[];
}

interface TrendChartProps {
  labels: string[];
  /** Long label for the tooltip and table ("Mon 1 Dec 2026", "Week of 1 Dec") */
  longLabels: string[];
  series: ChartSeries[];
  kind: "bar" | "line";
  format: (value: number) => string;
  height?: number;
  title: string;
}

const PAD = { top: 12, right: 12, bottom: 26, left: 56 };

/** 0 and 4–5 round steps that cover the data (negatives too) */
const niceTicks = (min: number, max: number) => {
  const low = Math.min(0, min);
  const high = Math.max(0, max, low === 0 ? 1 : 0);
  const rough = (high - low) / 4;
  const power = 10 ** Math.floor(Math.log10(rough || 1));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? rough;
  const start = Math.floor(low / step) * step;
  const end = Math.ceil(high / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) ticks.push(Math.round(value * 100) / 100);
  return ticks;
};

const shortMoney = (value: number) => {
  const size = Math.abs(value);
  if (size >= 1_000_000) return `${(value / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}M`;
  if (size >= 1_000) return `${(value / 1_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k`;
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
};

export function TrendChart({ labels, longLabels, series, kind, format, height = 220, title }: TrendChartProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.floor(entry.contentRect.width))));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const count = labels.length;
  const all = series.flatMap((item) => item.values);
  const ticks = niceTicks(Math.min(...all, 0), Math.max(...all, 0));
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const band = plotW / Math.max(count, 1);
  const x = (index: number) => PAD.left + band * index + band / 2;
  const y = (value: number) => PAD.top + plotH - ((value - yMin) / (yMax - yMin || 1)) * plotH;
  const zeroY = y(0);
  // About one label per 70 px
  const labelEvery = Math.max(1, Math.ceil(count / Math.max(1, Math.floor(plotW / 70))));
  const barW = Math.max(2, Math.min(28, band - 4));
  const isEmpty = all.every((value) => value === 0);

  const tooltipLeft = hover === null ? 0 : Math.min(Math.max(x(hover) - 90, 0), width - 180);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <div className="flex flex-wrap items-center gap-3">
          {series.length > 1 &&
            series.map((item) => (
              <span key={item.key} className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="h-0.5 w-4 rounded-full" style={{ background: item.color, height: kind === "line" ? 2 : 8, width: kind === "line" ? 16 : 8 }} aria-hidden />
                {item.name}
              </span>
            ))}
          <button type="button" onClick={() => setAsTable(!asTable)} className="min-h-8 text-xs font-medium text-brand-700 hover:underline">
            {asTable ? "Show chart" : "Show table"}
          </button>
        </div>
      </div>

      {asTable ? (
        <div className="max-h-72 overflow-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50 text-left text-xs text-gray-500">
              <tr>
                <th className="px-3 py-2 font-medium">Period</th>
                {series.map((item) => (
                  <th key={item.key} className="px-3 py-2 text-right font-medium">
                    {item.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {longLabels.map((label, index) => (
                <tr key={label}>
                  <td className="px-3 py-1.5 text-gray-700">{label}</td>
                  {series.map((item) => (
                    <td key={item.key} className="px-3 py-1.5 text-right tabular-nums text-gray-900">
                      {format(item.values[index])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={boxRef} className="relative w-full" onMouseLeave={() => setHover(null)}>
          <svg width={width} height={height} role="img" aria-label={title} className="block select-none">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? "#d1d5db" : "#f0f0f0"} strokeWidth={1} />
                <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-gray-500 text-[11px] tabular-nums">
                  {shortMoney(tick)}
                </text>
              </g>
            ))}
            {labels.map((label, index) =>
              index % labelEvery === 0 ? (
                <text key={`${label}-${index}`} x={x(index)} y={height - 8} textAnchor="middle" className="fill-gray-500 text-[11px]">
                  {label}
                </text>
              ) : null,
            )}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} stroke="#9ca3af" strokeWidth={1} />}

            {kind === "bar"
              ? series[0]?.values.map((value, index) => {
                  const top = Math.min(y(value), zeroY);
                  const h = Math.max(Math.abs(zeroY - y(value)), value === 0 ? 0 : 1);
                  return (
                    <rect
                      key={index}
                      x={x(index) - barW / 2}
                      y={top}
                      width={barW}
                      height={h}
                      rx={Math.min(4, barW / 2)}
                      fill={series[0].color}
                      opacity={hover === null || hover === index ? 1 : 0.55}
                    />
                  );
                })
              : series.map((item) => (
                  <g key={item.key}>
                    <polyline
                      points={item.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {(count <= 12 || hover !== null) &&
                      item.values.map((value, index) =>
                        count <= 12 || hover === index ? (
                          <circle key={index} cx={x(index)} cy={y(value)} r={hover === index ? 4.5 : 3} fill={item.color} stroke="#fff" strokeWidth={2} />
                        ) : null,
                      )}
                  </g>
                ))}

            {/* Hit areas: the whole column, wider than the mark */}
            {labels.map((label, index) => (
              <rect
                key={`hit-${label}-${index}`}
                x={PAD.left + band * index}
                y={PAD.top}
                width={band}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(index)}
                onClick={() => setHover(index)}
              />
            ))}
          </svg>
          {isEmpty && <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-sm text-gray-400">Nothing in this period</p>}
          {hover !== null && (
            <div
              className="pointer-events-none absolute top-1 z-10 w-[180px] rounded-lg border border-gray-200 bg-white p-2.5 text-xs shadow-lg"
              style={{ left: tooltipLeft }}
            >
              <p className="font-semibold text-gray-900">{longLabels[hover]}</p>
              {series.map((item) => (
                <p key={item.key} className="mt-1 flex items-center justify-between gap-2 text-gray-600">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: item.color }} aria-hidden />
                    {item.name}
                  </span>
                  <span className="font-medium tabular-nums text-gray-900">{format(item.values[hover])}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars (one colour): expenses by type, sales by channel */
export function BarList({ items, format, color = "#257de0", empty }: { items: { key: string; label: string; value: number; hint?: string }[]; format: (value: number) => string; color?: string; empty: string }) {
  const max = Math.max(...items.map((item) => Math.abs(item.value)), 1);
  if (!items.length) return <p className="py-6 text-center text-sm text-gray-400">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.key} title={`${item.label}: ${format(item.value)}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-gray-700">{item.label}</span>
            <span className="shrink-0 tabular-nums font-medium text-gray-900">
              {format(item.value)}
              {item.hint && <span className="ml-1.5 font-normal text-gray-500">{item.hint}</span>}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full" style={{ width: `${Math.max(2, (Math.abs(item.value) / max) * 100)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
