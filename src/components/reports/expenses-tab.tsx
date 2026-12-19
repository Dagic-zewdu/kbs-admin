"use client";

import clsx from "clsx";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { getErrorMessage } from "@/lib/api-error";
import { formatDayRange } from "@/lib/labels";
import { useGetExpensesReportQuery } from "@/store/api/reports.api";
import { Change, Loading, money, monthLabel, percentText, Section, Stat } from "./report-parts";

const ORANGE = "#f47230";

export function ExpensesTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetExpensesReportQuery(range);
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  const growing = report.types.filter((type) => type.difference > 0).sort((a, b) => b.difference - a.difference);
  const totals = report.months.map((_, index) => report.types.reduce((sum, type) => sum + type.byMonth[index], 0));
  const most = Math.max(...report.types.flatMap((type) => type.byMonth), 1);

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Expenses" value={money(report.total)} hint={<Change now={report.total} before={report.previousTotal} goodWhenUp={false} />} />
        <Stat label="Before" value={money(report.previousTotal)} hint={formatDayRange(report.previous.from, report.previous.to)} />
        <Stat label="Sales profit" value={money(report.salesProfit)} hint="Paid sales" />
        <Stat
          label="Expenses take of the profit"
          value={percentText(report.shareOfProfit)}
          tone={report.shareOfProfit === null ? undefined : report.shareOfProfit >= 100 ? "bad" : report.shareOfProfit >= 60 ? "warn" : "good"}
          hint={report.shareOfProfit !== null && report.shareOfProfit >= 100 ? "More than the profit" : "The rest is net profit"}
        />
      </dl>

      <Section title="Growing expenses" description="Types that cost more than the period before, biggest growth first.">
        {growing.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">No expense grew.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {growing.map((type) => (
              <li key={type.typeId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium text-gray-900">{type.name}</span>
                  <span className="block text-xs text-gray-500">
                    {money(type.previous)} → {money(type.total)}
                  </span>
                </span>
                <span className="shrink-0 text-right font-semibold text-red-700 tabular-nums">
                  +{money(type.difference)}
                  {type.change !== null && <span className="block text-xs font-normal">+{percentText(type.change)}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="What each expense costs" description="Its share of the sales profit, and the last 6 months.">
        {report.types.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">No expenses in these dates.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left sm:px-4">Type</th>
                  <th className="px-3 py-2 text-right">This period</th>
                  <th className="px-3 py-2 text-right">Change</th>
                  <th className="px-3 py-2 text-right">Of the profit</th>
                  <th className="px-3 py-2 text-left sm:px-4">
                    {monthLabel(report.months[0])} – {monthLabel(report.months.at(-1)!)}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.types.map((type) => (
                  <tr key={type.typeId}>
                    <td className="px-3 py-2.5 sm:px-4">
                      <span className="block font-medium text-gray-900">{type.name}</span>
                      <span className="block text-xs text-gray-500">
                        {type.count} {type.count === 1 ? "expense" : "expenses"}
                        {type.owner > 0 && ` · ${money(type.owner)} owner's own`}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">{money(type.total)}</td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      <Change now={type.total} before={type.previous} goodWhenUp={false} />
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">{percentText(type.shareOfProfit)}</td>
                    <td className="px-3 py-2.5 sm:px-4">
                      <span className="flex h-8 items-end gap-1" title={type.byMonth.map((value, index) => `${monthLabel(report.months[index])}: ${money(value)}`).join("\n")}>
                        {type.byMonth.map((value, index) => (
                          <span key={report.months[index]} className="w-3 rounded-sm" style={{ height: `${Math.max(value > 0 ? 8 : 2, (value / most) * 100)}%`, background: value > 0 ? ORANGE : "#e5e7eb" }} />
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Expenses month by month">
        <TrendChart
          title="All expenses"
          kind="bar"
          labels={report.months.map((month) => monthLabel(month))}
          longLabels={report.months.map((month) => monthLabel(month, true))}
          format={money}
          series={[{ key: "expenses", name: "Expenses", color: ORANGE, values: totals }]}
        />
      </Section>
    </div>
  );
}
