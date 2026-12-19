"use client";

import clsx from "clsx";
import Link from "next/link";
import { getErrorMessage } from "@/lib/api-error";
import { useGetSuppliersReportQuery } from "@/store/api/reports.api";
import { Loading, money, percentText, Section, Stat } from "./report-parts";

export function SuppliersTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetSuppliersReportQuery(range);
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  const { totals } = report;

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Received (at cost)" value={money(totals.receivedCost)} hint="Deliveries that arrived" />
        <Stat label="Paid to suppliers" value={money(totals.paid)} hint="In these dates" />
        <Stat label="We owe now" value={money(totals.owed)} tone={totals.overdue > 0 ? "bad" : totals.owed > 0 ? "warn" : undefined} hint={totals.overdue > 0 ? `${money(totals.overdue)} late` : "Nothing late"} />
        <Stat label="Profit on their products" value={money(totals.profit)} tone={totals.profit < 0 ? "bad" : "good"} hint={`Paid sales ${money(totals.revenue)}`} />
      </dl>

      <Section title="Each supplier" description="Most profit first. Sold of all = how much of everything they brought is sold.">
        {report.suppliers.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">No deliveries from suppliers yet.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left sm:px-4">Supplier</th>
                  <th className="px-3 py-2 text-right">Received</th>
                  <th className="px-3 py-2 text-right">Paid</th>
                  <th className="px-3 py-2 text-right">We owe</th>
                  <th className="px-3 py-2 text-right">Units sold</th>
                  <th className="px-3 py-2 text-right">Profit</th>
                  <th className="px-3 py-2 text-right">Sold of all</th>
                  <th className="px-3 py-2 text-right sm:px-4">Stock left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.suppliers.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2.5 sm:px-4">
                      <Link href={`/suppliers/${row.id}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
                        {row.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                      {money(row.receivedCost)}
                      {row.receivedUnits > 0 && <span className="block text-xs text-gray-500">{row.receivedUnits} units</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">{money(row.paid)}</td>
                    <td className={clsx("px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums", row.overdue > 0 ? "text-red-700" : row.owed > 0 ? "text-amber-800" : "text-gray-500")}>
                      {money(row.owed)}
                      {row.overdue > 0 && <span className="block text-xs">{money(row.overdue)} late</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{row.soldUnits}</td>
                    <td className={clsx("px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums", row.profit < 0 ? "text-red-700" : "text-emerald-700")}>
                      {money(row.profit)}
                      {row.margin !== null && <span className="block text-xs text-gray-500">{percentText(row.margin)}</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                      {percentText(row.soldShare)}
                      <span className="block text-xs text-gray-500">
                        {row.allSold} of {row.allReceived}
                      </span>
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
        )}
      </Section>
    </div>
  );
}
