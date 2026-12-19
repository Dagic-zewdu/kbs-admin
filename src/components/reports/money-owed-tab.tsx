"use client";

import clsx from "clsx";
import Link from "next/link";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay } from "@/lib/labels";
import { useGetMoneyOwedReportQuery } from "@/store/api/reports.api";
import { Loading, money, Section, Stat } from "./report-parts";

const code = (number: number) => `S-${String(number).padStart(6, "0")}`;

function Row({ label, value, href, tone, hint }: { label: string; value: number; href?: string; tone?: "warn" | "bad"; hint?: string }) {
  return (
    <li className="flex items-baseline justify-between gap-3 py-2 text-sm">
      <span className="min-w-0">
        {href ? (
          <Link href={href} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
            {label}
          </Link>
        ) : (
          <span className="font-medium text-gray-900">{label}</span>
        )}
        {hint && <span className="block text-xs text-gray-500">{hint}</span>}
      </span>
      <span className={clsx("shrink-0 font-semibold tabular-nums", tone === "bad" ? "text-red-700" : tone === "warn" ? "text-amber-800" : "text-gray-900")}>{money(value)}</span>
    </li>
  );
}

export function MoneyOwedTab() {
  const { data, error, isFetching } = useGetMoneyOwedReportQuery();
  if (error) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{getErrorMessage(error)}</p>;
  const report = data?.data;
  if (!report) return <Loading />;
  const { customers } = report;

  return (
    <div className={clsx("space-y-5 transition-opacity", isFetching && "opacity-70")}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Coming in" value={money(report.comingIn)} hint="Customers owe us + cash deliverers hold" />
        <Stat label="Going out" value={money(report.goingOut)} tone={report.goingOut > 0 ? "warn" : undefined} hint="Suppliers, lenders, deliverer fees, refunds" />
        <Stat label="Balance" value={money(report.balance)} tone={report.balance < 0 ? "bad" : "good"} hint={report.balance < 0 ? "We owe more than we are owed" : "We are owed more than we owe"} />
        <Stat label="Stock (at cost)" value={money(report.stock.cost)} hint={`${report.stock.units} units · ${money(report.stock.sell)} at selling price`} />
      </dl>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Customers owe us" description={`${money(customers.total)} on ${customers.count} ${customers.count === 1 ? "sale" : "sales"}.`}>
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            {[
              { label: "0–7 days", value: customers.upTo7 },
              { label: "8–30 days", value: customers.upTo30 },
              { label: "Over 30 days", value: customers.over30, tone: customers.over30 > 0 },
            ].map((item) => (
              <div key={item.label} className={clsx("rounded-lg border p-2", item.tone ? "border-red-200 bg-red-50" : "border-gray-100 bg-gray-50")}>
                <p className="text-xs text-gray-500">{item.label}</p>
                <p className={clsx("font-semibold tabular-nums", item.tone ? "text-red-700" : "text-gray-900")}>{money(item.value)}</p>
              </div>
            ))}
          </div>
          {customers.oldest.length > 0 && (
            <>
              <h3 className="mt-4 text-xs font-semibold tracking-wide text-gray-500 uppercase">Oldest first</h3>
              <ul className="divide-y divide-gray-100">
                {customers.oldest.map((sale) => (
                  <Row
                    key={sale.id}
                    label={`${code(sale.number)} · ${sale.customerName ?? "Walk-in"}`}
                    hint={`${formatDay(sale.soldOn)} · ${sale.days} days ago${sale.customerPhone ? ` · ${sale.customerPhone}` : ""}`}
                    value={sale.left}
                    href={`/sales/${sale.id}`}
                    tone={sale.days > 30 ? "bad" : "warn"}
                  />
                ))}
              </ul>
            </>
          )}
          {report.refunds.count > 0 && (
            <p className="mt-3 text-sm text-violet-800">
              To refund: {money(report.refunds.total)} on {report.refunds.count} {report.refunds.count === 1 ? "sale" : "sales"} (paid more than they kept).
            </p>
          )}
        </Section>

        <div className="space-y-5">
          <Section title="We owe suppliers" description={report.suppliers.overdue > 0 ? `${money(report.suppliers.overdue)} is late.` : "Nothing is late."}>
            {report.suppliers.items.length === 0 ? (
              <p className="py-2 text-sm text-gray-500">Nothing.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {report.suppliers.items.map((supplier) => (
                  <Row
                    key={supplier.id}
                    label={supplier.name}
                    href={`/suppliers/${supplier.id}`}
                    value={supplier.owed}
                    tone={supplier.overdue > 0 ? "bad" : "warn"}
                    hint={supplier.overdue > 0 ? `${money(supplier.overdue)} late` : supplier.payBy ? `Pay by ${formatDay(supplier.payBy)}` : undefined}
                  />
                ))}
              </ul>
            )}
          </Section>
          <Section title="We owe lenders">
            {report.lenders.items.length === 0 ? (
              <p className="py-2 text-sm text-gray-500">Nothing.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {report.lenders.items.map((lender) => (
                  <Row key={lender.id} label={lender.name} href={`/loans/${lender.id}`} value={lender.owed} tone="warn" />
                ))}
              </ul>
            )}
          </Section>
          <Section title="Deliverers" description={`They hold ${money(report.deliverers.cashHeld)} of customer cash; we owe them ${money(report.deliverers.feesOwed)} in fees.`}>
            {report.deliverers.items.length === 0 ? (
              <p className="py-2 text-sm text-gray-500">Nothing held, nothing owed.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {report.deliverers.items.map((deliverer) => (
                  <Row
                    key={deliverer.id}
                    label={deliverer.name}
                    href={`/deliverers/${deliverer.id}`}
                    value={deliverer.cashHeld}
                    hint={deliverer.feesOwed > 0 ? `Holds cash · we owe ${money(deliverer.feesOwed)} in fees` : "Holds cash"}
                  />
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
