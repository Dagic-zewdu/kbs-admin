"use client";

import clsx from "clsx";
import { BarList } from "@/components/dashboard/trend-chart";
import { getErrorMessage } from "@/lib/api-error";
import { useGetSalesReportQuery } from "@/store/api/reports.api";
import { returnReasonLabels, type ReturnReason } from "@/types/sale";
import { Change, Loading, money, percentText, Section, Stat } from "./report-parts";

const BLUE = "#257de0";
const salesText = (count: number) => `${count} ${count === 1 ? "sale" : "sales"}`;
const perDayText = (value: number) => (value >= 0.1 || value === 0 ? value.toLocaleString(undefined, { maximumFractionDigits: 1 }) : "<0.1");

/** 24 small bars: when customers buy */
function Hours({ hours }: { hours: { hour: number; count: number; total: number }[] }) {
  const most = Math.max(...hours.map((hour) => hour.count), 1);
  const best = hours.reduce((top, hour) => (hour.count > top.count ? hour : top), hours[0]);
  const shown = hours.filter((hour) => hour.hour >= 6 && hour.hour <= 23);
  const hourText = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
  return (
    <div>
      <div className="flex h-32 items-end gap-1" role="img" aria-label={`Sales by hour, most at ${hourText(best.hour)}`}>
        {shown.map((hour) => (
          <div key={hour.hour} className="flex h-full flex-1 flex-col justify-end" title={`${hourText(hour.hour)}–${hourText(hour.hour + 1)}: ${salesText(hour.count)}, ${money(hour.total)}`}>
            <div className="rounded-t-sm" style={{ height: `${hour.count ? Math.max(6, (hour.count / most) * 100) : 2}%`, background: hour.count ? BLUE : "#e5e7eb" }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-gray-500">
        {shown.map((hour) => (
          <span key={hour.hour} className="flex-1 text-center">
            {hour.hour % 3 === 0 ? hour.hour : ""}
          </span>
        ))}
      </div>
      {best.count > 0 && (
        <p className="mt-2 text-sm text-gray-600">
          Busiest hour: {hourText(best.hour)}–{hourText(best.hour + 1)} ({salesText(best.count)}).
        </p>
      )}
      {hours.some((hour) => hour.count && (hour.hour < 6)) && <p className="text-xs text-gray-500">Sales before 06:00 are counted but not drawn.</p>}
    </div>
  );
}

export function SalesTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetSalesReportQuery(range);
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  const { totals: now, previousTotals: before } = report;
  const bestDay = report.weekdays.reduce((top, day) => (day.total > top.total ? day : top), report.weekdays[0]);

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={String(now.count)} hint={<span>{perDayText(now.perDay)} a day · <Change now={now.count} before={before.count} /></span>} />
        <Stat label="Customers pay" value={money(now.total)} hint={<Change now={now.total} before={before.total} />} />
        <Stat label="Average sale" value={money(now.average)} hint={<span>{now.unitsPerSale} units · <Change now={now.average} before={before.average} /></span>} />
        <Stat label="From lives" value={String(now.fromLive)} hint={`${money(now.liveTotal)} · ${now.delivered} delivered`} />
      </dl>

      <Section title="By channel" description="Where the customers came from, against the period before.">
        {report.channels.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">No sales in these dates.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left sm:px-4">Channel</th>
                  <th className="px-3 py-2 text-right">Sales</th>
                  <th className="px-3 py-2 text-right">Customers pay</th>
                  <th className="px-3 py-2 text-right">Change</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell sm:px-4">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.channels.map((channel) => (
                  <tr key={channel.channelId}>
                    <td className="px-3 py-2.5 sm:px-4">
                      <span className="block font-medium text-gray-900">{channel.name}</span>
                      {channel.fromLive > 0 && <span className="block text-xs text-gray-500">{channel.fromLive} from lives</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{channel.count}</td>
                    <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">{money(channel.total)}</td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      <Change now={channel.total} before={channel.previous} />
                    </td>
                    <td className="hidden px-3 py-2.5 text-right whitespace-nowrap text-emerald-700 tabular-nums sm:table-cell sm:px-4">{money(channel.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Days of the week" description={bestDay.total > 0 ? `Best day: ${bestDay.day}.` : undefined}>
          <BarList items={report.weekdays.map((day) => ({ key: day.day, label: day.day, value: day.total, hint: salesText(day.count) }))} format={money} empty="No sales in these dates." />
        </Section>
        <Section title="Hours of the day" description="Ethiopian time.">
          <Hours hours={report.hours} />
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Section title="Returns" description="On the day the customer brought them back.">
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Returns</dt>
              <dd className="font-medium">
                {report.returns.count} · {report.returns.units} units
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Given back</dt>
              <dd className="font-medium tabular-nums">{money(report.returns.total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Damaged, written off</dt>
              <dd className={clsx("font-medium tabular-nums", report.returns.damagedCost > 0 && "text-red-700")}>
                {report.returns.damagedUnits} units · {money(report.returns.damagedCost)}
              </dd>
            </div>
          </dl>
          {report.returns.byReason.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm text-gray-600">
              {report.returns.byReason.map((row) => (
                <li key={row.reason} className="flex justify-between">
                  <span>{returnReasonLabels[row.reason as ReturnReason] ?? row.reason}</span>
                  <span>{row.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Cancelled" description="On the day they were cancelled.">
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Sales cancelled</dt>
              <dd className="font-medium">{report.cancels.count}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Their value</dt>
              <dd className="font-medium tabular-nums">{money(report.cancels.value)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Delivery fees we lost</dt>
              <dd className={clsx("font-medium tabular-nums", report.cancels.deliveryLost > 0 && "text-red-700")}>{money(report.cancels.deliveryLost)}</dd>
            </div>
          </dl>
          {report.cancels.reasons.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm text-gray-600">
              {report.cancels.reasons.map((row) => (
                <li key={row.reason} className="flex justify-between gap-3">
                  <span className="truncate">{row.reason}</span>
                  <span>{row.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Discounts given" description="They come off the profit.">
          <p className="text-2xl font-semibold text-gray-900 tabular-nums">{money(report.discounts.total)}</p>
          <p className="text-sm text-gray-500">
            {report.discounts.sales} {report.discounts.sales === 1 ? "sale" : "sales"} · {percentText(report.discounts.share)} of the prices
          </p>
          <dl className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Products on discount</dt>
              <dd className="tabular-nums">{money(report.discounts.onProducts)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Agreed with customers</dt>
              <dd className="tabular-nums">{money(report.discounts.agreed)}</dd>
            </div>
          </dl>
        </Section>
      </div>
    </div>
  );
}
