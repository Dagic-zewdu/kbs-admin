"use client";

import clsx from "clsx";
import { getErrorMessage } from "@/lib/api-error";
import { useGetCategoriesReportQuery } from "@/store/api/reports.api";
import type { GroupReport } from "@/types/report";
import { Change, Loading, money, percentText, Section } from "./report-parts";

function GroupTable({ rows, empty }: { rows: GroupReport[]; empty: string }) {
  if (!rows.length) return <p className="py-4 text-center text-sm text-gray-500">Nothing sold or in stock.</p>;
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
          <tr>
            <th className="px-3 py-2 text-left sm:px-4">Name</th>
            <th className="px-3 py-2 text-right">Units</th>
            <th className="px-3 py-2 text-right">Paid sales</th>
            <th className="px-3 py-2 text-right">Change</th>
            <th className="px-3 py-2 text-right">Profit</th>
            <th className="px-3 py-2 text-right sm:px-4">Stock (cost)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row) => (
            <tr key={row.id ?? "none"}>
              <td className="px-3 py-2.5 sm:px-4">
                <span className={clsx("block font-medium", row.name ? "text-gray-900" : "text-gray-500 italic")}>{row.name ?? empty}</span>
                {row.parent && <span className="block text-xs text-gray-500">in {row.parent}</span>}
                {row.share !== null && (
                  <span className="mt-1 block h-1.5 w-24 rounded-full bg-gray-100">
                    <span className="block h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.max(2, row.share)}%` }} />
                  </span>
                )}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">{row.units}</td>
              <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                {money(row.revenue)}
                {row.share !== null && <span className="block text-xs text-gray-500">{percentText(row.share)} of all</span>}
              </td>
              <td className="px-3 py-2.5 text-right text-xs">
                <Change now={row.revenue} before={row.previousRevenue} />
              </td>
              <td className={clsx("px-3 py-2.5 text-right whitespace-nowrap tabular-nums", row.profit < 0 ? "text-red-700" : "text-emerald-700")}>
                {money(row.profit)}
                {row.margin !== null && <span className="block text-xs text-gray-500">{percentText(row.margin)}</span>}
              </td>
              <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums sm:px-4">
                {money(row.stockValue)}
                <span className="block text-xs text-gray-500">{row.stockUnits} units</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CategoriesTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetCategoriesReportQuery(range);
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <Section title="Main categories" description="By each product's main category. Paid sales and profit of paid sales.">
        <GroupTable rows={report.categories} empty="No category" />
      </Section>
      <Section title="Brands">
        <GroupTable rows={report.brands} empty="No brand" />
      </Section>
    </div>
  );
}
