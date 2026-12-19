"use client";

import clsx from "clsx";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getErrorMessage } from "@/lib/api-error";
import { formatDayRange } from "@/lib/labels";
import { decimalText } from "@/lib/numbers";
import { useGetLoansReportQuery } from "@/store/api/reports.api";
import { useUpdateSettingsMutation } from "@/store/api/settings.api";
import { Loading, money, Section, Stat } from "./report-parts";

/** The share of the net profit for the loans: changed here, saved in the company settings */
function PercentEditor({ percent }: { percent: number }) {
  const [text, setText] = useState(String(percent));
  const [update, { isLoading, error, reset }] = useUpdateSettingsMutation();
  const value = Number(text);
  const isValid = text.trim() !== "" && value >= 0 && value <= 100;
  const isChanged = isValid && value !== percent;
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (isChanged) await update({ loanPaymentPercent: value });
      }}
    >
      <label className="block text-sm">
        <span className="block font-medium text-gray-700">Share of the net profit for loans</span>
        <span className="mt-1 flex items-center gap-1.5">
          <input
            value={text}
            onChange={(event) => (setText(decimalText(event.target.value).slice(0, 6)), reset())}
            inputMode="decimal"
            aria-invalid={!isValid}
            className="h-10 w-20 rounded-lg border border-gray-300 px-3 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none"
          />
          <span className="text-gray-500">%</span>
        </span>
      </label>
      <button type="submit" disabled={!isChanged || isLoading} className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 disabled:bg-brand-300">
        {isLoading ? "Saving…" : "Save"}
      </button>
      {!isValid && <p className="w-full text-sm text-red-700">Between 0 and 100.</p>}
      {error && <p className="w-full text-sm text-red-700">{getErrorMessage(error)}</p>}
    </form>
  );
}

export function LoansTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetLoansReportQuery(range);
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="We owe" value={money(report.owed)} tone={report.owed > 0 ? "warn" : "good"} hint={`${report.lendersOwed} ${report.lendersOwed === 1 ? "lender" : "lenders"}`} />
        <Stat label="Net profit" value={money(report.netProfit)} tone={report.netProfit < 0 ? "bad" : undefined} hint={formatDayRange(report.current.from, report.current.to)} />
        <Stat label={`Suggested payment (${report.percent}%)`} value={money(report.suggested)} hint={report.leftToSuggest > 0 ? `${money(report.leftToSuggest)} still to pay` : "Paid"} />
        <Stat label="Paid back" value={money(report.repaid)} hint="In these dates" />
      </dl>

      {report.paidMoreThanProfit && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          The loan payments ({money(report.repaid)}) are more than the net profit ({money(report.netProfit)}): they came from money the business had, not from this profit.
        </p>
      )}

      <Section title="How much to pay" description="A share of the net profit (paid sales − expenses) goes to the loans; the rest stays in the business.">
        <div className="space-y-4">
          <PercentEditor key={report.percent} percent={report.percent} />
          {report.owed > 0 && (
            <p className="text-sm text-gray-700">
              {report.recent.perMonth > 0 ? (
                <>
                  A usual month leaves {money(report.recent.averageNetProfit)} net profit (average of {formatDayRange(report.recent.from, report.recent.to)}). At {report.percent}%,{" "}
                  <strong>{money(report.recent.perMonth)} a month</strong> pays everything back in{" "}
                  <strong>
                    {report.recent.monthsToPayAll} {report.recent.monthsToPayAll === 1 ? "month" : "months"}
                  </strong>
                  .
                </>
              ) : (
                <>The last 3 months left no net profit ({formatDayRange(report.recent.from, report.recent.to)}), so there is nothing to pay the loans with at this pace.</>
              )}
            </p>
          )}
        </div>
      </Section>

      <Section title="Each lender" description="The suggested payment is shared by what each lender is owed, so they are all paid off together.">
        {report.lenders.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">
            We owe no one. <Link href="/loans" className="font-medium text-brand-700 hover:underline">Loans</Link>
          </p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left sm:px-4">Lender</th>
                  <th className="px-3 py-2 text-right">We owe</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell">Paid back</th>
                  <th className="px-3 py-2 text-right sm:px-4">Pay now</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.lenders.map((lender) => (
                  <tr key={lender.id}>
                    <td className="px-3 py-2.5 sm:px-4">
                      <Link href={`/loans/${lender.id}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
                        {lender.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap text-amber-800 tabular-nums">{money(lender.owed)}</td>
                    <td className="hidden px-3 py-2.5 text-right whitespace-nowrap text-gray-600 tabular-nums sm:table-cell">{money(lender.repaid)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums sm:px-4">{money(lender.suggested)}</td>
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
