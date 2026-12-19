"use client";

import clsx from "clsx";
import { AlertTriangle, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { getErrorMessage } from "@/lib/api-error";
import { formatDayRange } from "@/lib/labels";
import { useGetHealthReportQuery } from "@/store/api/reports.api";
import type { ReportMoney } from "@/types/report";
import { Change, Loading, money, monthLabel, percentText, Section, Stat } from "./report-parts";

const BLUE = "#257de0";
const ORANGE = "#f47230";
const AQUA = "#00b894";

const expensesOf = (money: ReportMoney) => money.businessExpenses + money.ownerExpenses;
const grossMargin = (money: ReportMoney) => (money.revenue > 0 ? (money.grossProfit / money.revenue) * 100 : null);

/** Growing, steady, falling or losing money, and the reasons, biggest first */
const verdictOf = (now: ReportMoney, before: ReportMoney) => {
  const change = before.netProfit !== 0 ? ((now.netProfit - before.netProfit) / Math.abs(before.netProfit)) * 100 : now.netProfit > 0 ? 100 : 0;
  const state =
    now.netProfit < 0
      ? { tone: "bad" as const, icon: AlertTriangle, title: "Losing money", text: `Expenses are more than the profit of the paid sales by ${money(-now.netProfit)}.` }
      : change >= 10
        ? {
            tone: "good" as const,
            icon: TrendingUp,
            title: "Growing",
            text:
              before.netProfit > 0
                ? `Net profit is ${money(now.netProfit)}, ${Math.round(change)}% more than the period before.`
                : `Net profit is ${money(now.netProfit)}; the period before had ${before.netProfit < 0 ? `a loss of ${money(-before.netProfit)}` : "none"}.`,
          }
        : change <= -10
          ? { tone: "warn" as const, icon: TrendingDown, title: "Falling", text: `Net profit is ${money(now.netProfit)}, ${Math.round(-change)}% less than the period before.` }
          : { tone: "steady" as const, icon: Minus, title: "Steady", text: `Net profit is ${money(now.netProfit)}, about the same as the period before.` };

  const reasons: { impact: number; text: string }[] = [];
  const profitChange = now.profit - before.profit;
  if (Math.abs(profitChange) >= 1) {
    const revenueChange = before.revenue > 0 ? Math.round(((now.revenue - before.revenue) / before.revenue) * 100) : null;
    reasons.push({
      impact: profitChange,
      text: `Sales profit ${profitChange > 0 ? "up" : "down"} ${money(Math.abs(profitChange))}${revenueChange !== null ? ` (paid sales ${revenueChange >= 0 ? "+" : ""}${revenueChange}%)` : ""}.`,
    });
  }
  const expenseChange = expensesOf(now) - expensesOf(before);
  if (Math.abs(expenseChange) >= 1) reasons.push({ impact: -expenseChange, text: `Expenses ${expenseChange > 0 ? "up" : "down"} ${money(Math.abs(expenseChange))}.` });
  const marginNow = grossMargin(now);
  const marginBefore = grossMargin(before);
  if (marginNow !== null && marginBefore !== null && Math.abs(marginNow - marginBefore) >= 2) {
    reasons.push({
      impact: (now.revenue * (marginNow - marginBefore)) / 100,
      text: `Each sale keeps ${Math.round(marginNow)}% after the product cost, against ${Math.round(marginBefore)}% before${marginNow < marginBefore ? " (more discounts, or costs went up)" : ""}.`,
    });
  }
  reasons.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  if (now.profitWaiting > 0) reasons.push({ impact: 0, text: `${money(now.profitWaiting)} more profit comes when ${now.unpaidSales} unpaid ${now.unpaidSales === 1 ? "sale is" : "sales are"} paid.` });
  return { ...state, reasons: reasons.map((reason) => reason.text) };
};

/** One line of the statement: this period, the one before, and the change */
function Line({ label, now, before, minus, strong, goodWhenUp = true, hint }: { label: string; now: number; before: number; minus?: boolean; strong?: boolean; goodWhenUp?: boolean; hint?: string }) {
  return (
    <tr className={clsx(strong && "bg-gray-50 font-semibold")}>
      <td className="px-3 py-2.5 sm:px-4">
        <span className={clsx("block", strong ? "text-gray-900" : "text-gray-700")}>
          {minus && <span className="mr-1 text-gray-400">−</span>}
          {label}
        </span>
        {hint && <span className="block text-xs font-normal text-gray-500">{hint}</span>}
      </td>
      <td className={clsx("px-3 py-2.5 text-right whitespace-nowrap tabular-nums", now < 0 ? "text-red-700" : "text-gray-900")}>{money(now)}</td>
      <td className="hidden px-3 py-2.5 text-right whitespace-nowrap text-gray-500 tabular-nums sm:table-cell">{money(before)}</td>
      <td className="px-3 py-2.5 text-right text-xs sm:px-4">
        <Change now={now} before={before} goodWhenUp={goodWhenUp} />
      </td>
    </tr>
  );
}

export function HealthTab({ range }: { range: { from: string; to: string } }) {
  const { data, error, isFetching } = useGetHealthReportQuery(range);
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  const { current: now, previous: before } = report;
  const verdict = verdictOf(now, before);
  const Icon = verdict.icon;

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <section
        className={clsx(
          "rounded-xl border p-4 sm:p-5",
          verdict.tone === "good" ? "border-emerald-200 bg-emerald-50" : verdict.tone === "bad" ? "border-red-200 bg-red-50" : verdict.tone === "warn" ? "border-amber-200 bg-amber-50" : "border-gray-200 bg-white",
        )}
      >
        <div className="flex items-start gap-3">
          <Icon
            className={clsx("mt-0.5 size-6 shrink-0", verdict.tone === "good" ? "text-emerald-700" : verdict.tone === "bad" ? "text-red-700" : verdict.tone === "warn" ? "text-amber-700" : "text-gray-500")}
            aria-hidden
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-900">{verdict.title}</h2>
            <p className="text-sm text-gray-700">{verdict.text}</p>
            {verdict.reasons.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-gray-700">
                {verdict.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-gray-500">Compared with {formatDayRange(before.from, before.to)}.</p>
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Paid sales" value={money(now.revenue)} hint={<Change now={now.revenue} before={before.revenue} />} />
        <Stat label="Sales profit" value={money(now.profit)} hint={<Change now={now.profit} before={before.profit} />} />
        <Stat label="Expenses" value={money(expensesOf(now))} hint={<Change now={expensesOf(now)} before={expensesOf(before)} goodWhenUp={false} />} />
        <Stat label="Net profit" value={money(now.netProfit)} tone={now.netProfit < 0 ? "bad" : "good"} hint={`${percentText(now.margin)} of paid sales`} />
      </dl>

      <Section title="Where the money went" description="Paid sales only. Unpaid sales count once they are paid.">
        <div className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 text-xs font-semibold tracking-wide text-gray-500 uppercase">
              <tr>
                <th className="px-3 py-2 text-left sm:px-4" />
                <th className="px-3 py-2 text-right">This period</th>
                <th className="hidden px-3 py-2 text-right sm:table-cell">Before</th>
                <th className="px-3 py-2 text-right sm:px-4">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <Line label="Paid sales" hint={`${now.paidSales} sales, after ${money(now.discounts)} of discounts. Without VAT and delivery`} now={now.revenue} before={before.revenue} />
              <Line label="Cost of the products" now={now.cost} before={before.cost} minus goodWhenUp={false} />
              <Line label="Gross profit" now={now.grossProfit} before={before.grossProfit} strong />
              {(now.delivery !== 0 || before.delivery !== 0) && <Line label="Delivery we paid" now={now.delivery} before={before.delivery} minus goodWhenUp={false} />}
              <Line label="Sales profit" now={now.profit} before={before.profit} strong />
              <Line label="Business expenses" now={now.businessExpenses} before={before.businessExpenses} minus goodWhenUp={false} />
              <Line label="Owner's own spending" now={now.ownerExpenses} before={before.ownerExpenses} minus goodWhenUp={false} />
              <Line label="Net profit" now={now.netProfit} before={before.netProfit} strong />
              {now.tithe && before.tithe && <Line label="Tithe (Asrat)" now={now.tithe.due} before={before.tithe.due} minus goodWhenUp={false} />}
              <Line label="Loans paid back" now={now.loanRepaid} before={before.loanRepaid} minus goodWhenUp={false} />
              <Line label="Left in the business" now={now.left} before={before.left} strong />
            </tbody>
          </table>
        </div>
        {now.unpaidSales > 0 && (
          <p className="mt-3 text-sm text-amber-800">
            Not counted yet: {now.unpaidSales} unpaid {now.unpaidSales === 1 ? "sale" : "sales"}, {money(now.unpaidAmount)} to collect, {money(now.profitWaiting)} profit.
          </p>
        )}
        {now.vat > 0 && <p className="mt-1 text-xs text-gray-500">VAT collected ({money(now.vat)}) is not profit: it goes to the government.</p>}
      </Section>

      <Section title="The last 12 months" description="Paid sales profit, expenses and net profit, month by month.">
        <TrendChart
          title="Net profit = profit − expenses"
          kind="line"
          labels={report.months.map((month) => monthLabel(month.month))}
          longLabels={report.months.map((month) => monthLabel(month.month, true))}
          format={money}
          series={[
            { key: "profit", name: "Sales profit", color: BLUE, values: report.months.map((month) => month.profit) },
            { key: "expenses", name: "Expenses", color: ORANGE, values: report.months.map((month) => month.expenses) },
            { key: "net", name: "Net profit", color: AQUA, values: report.months.map((month) => month.netProfit) },
          ]}
        />
      </Section>
    </div>
  );
}
