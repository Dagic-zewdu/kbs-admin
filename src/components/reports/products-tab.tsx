"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { BarList } from "@/components/dashboard/trend-chart";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay } from "@/lib/labels";
import { useGetProductsReportQuery } from "@/store/api/reports.api";
import type { ProductReportRow } from "@/types/report";
import { Loading, money, percentText, productName, Section, Stat } from "./report-parts";

const idleFilters = [
  { value: "all", label: "All" },
  { value: "d30", label: "30–59 days" },
  { value: "d60", label: "60–89 days" },
  { value: "d90", label: "90+ days" },
  { value: "never", label: "Never sold" },
] as const;
type IdleFilter = (typeof idleFilters)[number]["value"];
const inBucket = (row: ProductReportRow, filter: IdleFilter) =>
  filter === "all" ||
  (filter === "never" ? row.daysSinceSold === null : row.daysSinceSold !== null && (filter === "d90" ? row.daysSinceSold >= 90 : filter === "d60" ? row.daysSinceSold >= 60 && row.daysSinceSold < 90 : row.daysSinceSold < 60));

const chip = (isOn: boolean) =>
  clsx(
    "min-h-8 shrink-0 rounded-full border px-3 text-xs font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );

/** 2.3 a day, or "<0.1" for slow ones */
const perDayText = (value: number) => (value >= 0.1 ? value.toLocaleString(undefined, { maximumFractionDigits: 1 }) : value > 0 ? "<0.1" : "0");

const Name = ({ row }: { row: ProductReportRow }) => (
  <Link href={`/products/${row.productId}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
    {productName(row)}
  </Link>
);

export function ProductsTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetProductsReportQuery(range);
  const [idleFilter, setIdleFilter] = useState<IdleFilter>("all");
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  const idle = report.idle.summary;

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Products sold" value={String(report.sold.count)} hint={`${report.sold.units} units in ${report.current.days} days`} />
        <Stat label="Paid sales" value={money(report.sold.revenue)} hint={`Profit ${money(report.sold.profit)}`} />
        <Stat label="Running out" value={String(report.runningOut.length)} tone={report.runningOut.length ? "warn" : undefined} hint="Stock for 7 days or less" />
        <Stat label="Not selling (30+ days)" value={money(idle.all.value)} tone={idle.all.value > 0 ? "warn" : undefined} hint={`${idle.all.count} products, ${idle.all.units} units at cost`} />
      </dl>

      {report.runningOut.length > 0 && (
        <Section title="Running out: order again" description="Selling fast, with stock for a week or less at this speed.">
          <ul className="divide-y divide-gray-100">
            {report.runningOut.map((row) => (
              <li key={row.variationId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <Name row={row} />
                  <span className="block text-xs text-gray-500">
                    {perDayText(row.perDay)} a day · {row.stock} left
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-amber-800">{row.daysOfStock === 0 ? "Out now" : `${row.daysOfStock} ${row.daysOfStock === 1 ? "day" : "days"} left`}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Fast sellers" description="Most units sold first. Days of stock = how long the stock lasts at this speed.">
        {report.fast.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">Nothing sold in these dates.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left sm:px-4">Product</th>
                  <th className="px-3 py-2 text-right">Sold</th>
                  <th className="px-3 py-2 text-right">A day</th>
                  <th className="px-3 py-2 text-right">In stock</th>
                  <th className="px-3 py-2 text-right">Days of stock</th>
                  <th className="px-3 py-2 text-right sm:px-4">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.fast.map((row) => (
                  <tr key={row.variationId}>
                    <td className="px-3 py-2.5 sm:px-4">
                      <Name row={row} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{row.units}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{perDayText(row.perDay)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{row.stock}</td>
                    <td className={clsx("px-3 py-2.5 text-right tabular-nums", row.daysOfStock !== null && row.daysOfStock <= 7 && "font-semibold text-amber-800")}>{row.daysOfStock ?? "—"}</td>
                    <td className={clsx("px-3 py-2.5 text-right whitespace-nowrap tabular-nums sm:px-4", row.profit < 0 ? "text-red-700" : "text-emerald-700")}>
                      {money(row.profit)}
                      {row.margin !== null && <span className="block text-xs text-gray-500">{percentText(row.margin)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Best profit">
          <BarList
            items={report.bestProfit.map((row) => ({ key: row.variationId, label: productName(row), value: row.profit, hint: `${row.units} sold` }))}
            format={money}
            color="#00b894"
            empty="Nothing sold in these dates."
          />
        </Section>
        <Section title="Sold at a loss" description="Paid sales where the price, after discounts, was under the cost.">
          {report.losses.length === 0 ? (
            <p className="py-4 text-center text-sm text-gray-500">No product was sold at a loss.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {report.losses.map((row) => (
                <li key={row.variationId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <Name row={row} />
                    <span className="block text-xs text-gray-500">{row.units} sold</span>
                  </span>
                  <span className="shrink-0 font-semibold text-red-700 tabular-nums">{money(row.profit)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Not selling" description="In stock, not sold for 30 days or more: money held in the shelves, at cost.">
        <div className="mb-3 flex gap-1.5 overflow-x-auto">
          {idleFilters.map((item) => {
            const sum = item.value === "all" ? idle.all : idle[item.value];
            return (
              <button key={item.value} type="button" aria-pressed={idleFilter === item.value} onClick={() => setIdleFilter(item.value)} className={chip(idleFilter === item.value)}>
                {item.label} · {money(sum.value)}
              </button>
            );
          })}
        </div>
        {report.idle.items.filter((row) => inBucket(row, idleFilter)).length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">Every product in stock sold in the last 30 days.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left sm:px-4">Product</th>
                  <th className="px-3 py-2 text-right">In stock</th>
                  <th className="px-3 py-2 text-right">Money held</th>
                  <th className="px-3 py-2 text-right sm:px-4">Last sold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.idle.items
                  .filter((row) => inBucket(row, idleFilter))
                  .map((row) => (
                    <tr key={row.variationId}>
                      <td className="px-3 py-2.5 sm:px-4">
                        <Name row={row} />
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.stock}</td>
                      <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">{money(row.stockValue)}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap text-gray-600 sm:px-4">
                        {row.lastSoldOn ? `${formatDay(row.lastSoldOn)} · ${row.daysSinceSold} days` : "Never"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
        {idle.all.count > report.idle.items.length && <p className="mt-2 text-xs text-gray-500">The {report.idle.items.length} holding the most money are shown.</p>}
      </Section>
    </div>
  );
}
