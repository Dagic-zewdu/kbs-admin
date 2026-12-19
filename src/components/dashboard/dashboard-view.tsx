"use client";

import clsx from "clsx";
import { ArrowDownRight, ArrowUpRight, Boxes, HandCoins, Landmark, Package, Receipt, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay, formatPrice, SHOP_TIME_ZONE } from "@/lib/labels";
import { useAppSelector } from "@/store/hooks";
import { useGetDashboardQuery } from "@/store/api/dashboard.api";
import type { Dashboard, DashboardBucket, DashboardMoney } from "@/types/dashboard";
import { MostWished } from "@/components/wishlists/most-wished";
import { BarList, TrendChart } from "./trend-chart";

// Categorical slots 1–3, validated for colour-blind separation (light surface)
const BLUE = "#257de0";
const ORANGE = "#f47230";
const AQUA = "#00b894";

const dayText = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TIME_ZONE }).format(date);
const today = () => dayText(new Date());
const daysAgo = (days: number) => dayText(new Date(Date.now() - days * 86_400_000));

type Period = "today" | "7d" | "30d" | "6m" | "1y" | "all" | "custom";
const periods: { value: Period; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "6m", label: "6 months" },
  { value: "1y", label: "1 year" },
  { value: "all", label: "All" },
  { value: "custom", label: "Dates" },
];
const isPeriod = (value: string | null): value is Period => periods.some((item) => item.value === value);
const DEFAULT_PERIOD: Period = "30d";

const rangeOf = (period: Period, custom: { from: string; to: string }) => {
  switch (period) {
    case "today":
      return { from: today(), to: today() };
    case "7d":
      return { from: daysAgo(6), to: today() };
    case "30d":
      return { from: daysAgo(29), to: today() };
    case "6m":
      return { from: daysAgo(182), to: today() };
    case "1y":
      return { from: daysAgo(364), to: today() };
    case "custom":
      return custom;
    default:
      return {};
  }
};

const money = (value: number) => formatPrice(Math.round(value * 100) / 100);
const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );

const short: Record<DashboardBucket, Intl.DateTimeFormatOptions> = {
  day: { day: "numeric", month: "short" },
  week: { day: "numeric", month: "short" },
  month: { month: "short", year: "2-digit" },
};
const labelOf = (period: string, bucket: DashboardBucket, isLong: boolean) => {
  const date = new Date(`${period}T00:00:00`);
  if (!isLong) return date.toLocaleDateString(undefined, short[bucket]);
  if (bucket === "day") return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  if (bucket === "week") return `Week of ${date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
};

/** % change against the period before; "higher is better" decides the colour */
function Change({ now, before, goodWhenUp = true }: { now: number; before?: number; goodWhenUp?: boolean }) {
  if (before === undefined) return null;
  if (before === 0 && now === 0) return <span className="text-gray-400">No change</span>;
  if (before === 0) return <span className="text-gray-500">New this period</span>;
  const percent = ((now - before) / Math.abs(before)) * 100;
  const isUp = percent >= 0;
  const isGood = isUp === goodWhenUp;
  const Icon = isUp ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={clsx("inline-flex items-center gap-0.5 font-medium", Math.abs(percent) < 0.5 ? "text-gray-500" : isGood ? "text-emerald-700" : "text-red-700")}>
      <Icon className="size-3.5" aria-hidden />
      {Math.abs(percent).toLocaleString(undefined, { maximumFractionDigits: 0 })}%<span className="sr-only">{isUp ? " up" : " down"}</span>
      <span className="ml-1 font-normal text-gray-500">vs before</span>
    </span>
  );
}

interface CardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  children?: React.ReactNode;
  tone?: "default" | "good" | "bad" | "brand";
  href?: string;
}

function Card({ label, value, icon: Icon, children, tone = "default", href }: CardProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-gray-500 sm:text-sm">{label}</p>
        <span className={clsx("flex size-8 shrink-0 items-center justify-center rounded-lg", tone === "brand" ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-600")}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className={clsx("mt-2 truncate text-lg font-semibold tabular-nums sm:text-2xl", tone === "bad" ? "text-red-700" : tone === "good" ? "text-emerald-700" : "text-gray-900")}>{value}</p>
      <div className="mt-1 space-y-0.5 text-xs text-gray-500">{children}</div>
    </>
  );
  const classes = "block rounded-xl border border-gray-200 bg-white p-3.5 sm:p-5";
  return href ? (
    <Link href={href} className={clsx(classes, "hover:border-brand-300")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

function Section({ title, children, className, action }: { title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={clsx("rounded-xl border border-gray-200 bg-white p-4 sm:p-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MoneyCards({ data }: { data: Dashboard }) {
  const now = data.money;
  const before: Partial<DashboardMoney> = data.previous ?? {};
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Card label="Sales" value={money(now.sales)} icon={ShoppingBag} href="/sales">
        <p>
          {now.salesCount} sales · {now.unitsSold} units
        </p>
        <Change now={now.sales} before={before.sales} />
      </Card>
      <Card label="Profit (from sales)" value={money(now.profit)} icon={TrendingUp} tone={now.profit < 0 ? "bad" : "default"}>
        <p>{now.profitWaiting ? `Paid sales only · ${money(now.profitWaiting)} when the rest is paid` : now.sales > 0 ? `${((now.profit / now.sales) * 100).toFixed(0)}% of sales` : "After cost and delivery"}</p>
        <Change now={now.profit} before={before.profit} />
      </Card>
      <Card label="Expenses" value={money(now.expenses)} icon={Receipt} href="/expenses">
        <p>
          Business {money(now.businessExpenses)} · Owner {money(now.ownerExpenses)}
        </p>
        <Change now={now.expenses} before={before.expenses} goodWhenUp={false} />
      </Card>
      <Card label="Net profit" value={money(now.netProfit)} icon={Wallet} tone={now.netProfit < 0 ? "bad" : "brand"}>
        <p>Profit − expenses</p>
        <Change now={now.netProfit} before={before.netProfit} />
      </Card>
    </div>
  );
}

function StateCards({ data }: { data: Dashboard }) {
  const { products, stock, tithe } = data;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {tithe ? (
        <Card label={`Tithe (Asrat) ${tithe.rate}%`} value={money(tithe.due)} icon={Landmark} href="/tithe">
          <p>Paid {money(tithe.paid)} of this period</p>
          <p className={clsx(tithe.left > 0 && "font-medium text-amber-700")}>{tithe.left > 0 ? `${money(tithe.left)} still to give` : "Nothing left to give"}</p>
        </Card>
      ) : (
        <Card label="Tithe (Asrat)" value="Off" icon={Landmark} href="/settings">
          <p>Turn it on in Settings</p>
        </Card>
      )}
      <Card label="Products" value={String(products.total)} icon={Package} href="/products">
        <p>
          {products.live} live · {products.private} private · {products.draft} draft
        </p>
        <p>{products.variations} variations</p>
      </Card>
      <Card label="Stock (at cost)" value={money(stock.costValue)} icon={Boxes} href="/inventory">
        <p>{stock.units.toLocaleString()} units in stock</p>
        <p>Worth {money(stock.sellValue)} at selling price</p>
      </Card>
      <Card label="Money owed" value={money(data.customersOwe.amount)} icon={HandCoins}>
        <p>Customers owe us ({data.customersOwe.sales} sales)</p>
        <p className={clsx(data.suppliersOwed.amount > 0 && "font-medium text-amber-700")}>
          We owe suppliers {money(data.suppliersOwed.amount)}
          {data.suppliersOwed.overdue > 0 && `, ${money(data.suppliersOwed.overdue)} late`}
        </p>
        {data.lendersOwed.amount > 0 && (
          <p>
            <Link href="/loans" className="font-medium text-amber-700 hover:underline">
              We owe lenders {money(data.lendersOwed.amount)}
            </Link>
          </p>
        )}
      </Card>
    </div>
  );
}

function StockAlerts({ stock }: { stock: Dashboard["stock"] }) {
  const alerts = [
    { key: "out", label: "Out of stock", value: stock.out, color: "text-red-700" },
    { key: "low", label: "Low stock", value: stock.low, color: "text-amber-700" },
    { key: "expiring", label: "Expire within 3 months", value: stock.expiring, color: "text-orange-700" },
    { key: "expiring6m", label: "Expire within 6 months", value: stock.expiring6m, color: "text-yellow-700" },
    { key: "expired", label: "Have expired units", value: stock.expired, color: "text-red-700" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-2">
      {alerts.map((alert) => (
        <li key={alert.key} className={alert.key === "expired" ? "col-span-2" : undefined}>
          <Link href={`/inventory?filter=${alert.key}`} className="block rounded-lg border border-gray-200 p-3 hover:border-brand-300">
            <p className={clsx("text-xl font-semibold tabular-nums", alert.value > 0 ? alert.color : "text-gray-900")}>{alert.value}</p>
            <p className="text-xs text-gray-500">{alert.label}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The admin home page: the money of a period, in cards and charts */
export function DashboardView() {
  const user = useAppSelector((state) => state.auth.user);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked = params.get("period");
  const period: Period = isPeriod(asked) ? asked : DEFAULT_PERIOD;
  const custom = { from: params.get("from") || daysAgo(29), to: params.get("to") || today() };
  const range = rangeOf(period, custom);
  const { data, isLoading, isFetching, error } = useGetDashboardQuery(range);
  const dashboard = data?.data;

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  const choose = (value: Period) =>
    setParams(value === "custom" ? { period: value, from: custom.from, to: custom.to } : { period: value === DEFAULT_PERIOD ? null : value, from: null, to: null });

  const labels = dashboard?.trend.map((point) => labelOf(point.period, dashboard.bucket, false)) ?? [];
  const longLabels = dashboard?.trend.map((point) => labelOf(point.period, dashboard.bucket, true)) ?? [];
  const per = dashboard ? { day: "per day", week: "per week", month: "per month" }[dashboard.bucket] : "";

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">Hello, {user?.firstName} 👋</h1>
          <p className="mt-1 text-sm text-gray-500">
            {dashboard ? (dashboard.from === dashboard.to ? formatDay(dashboard.from) : `${formatDay(dashboard.from)} – ${formatDay(dashboard.to)}`) : "How the shop is doing."}
            {isFetching && !isLoading && <span className="ml-2 text-gray-400">Updating…</span>}
          </p>
        </div>
      </header>

      <div className="space-y-2">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Period">
          {periods.map((item) => (
            <button key={item.value} type="button" aria-pressed={period === item.value} onClick={() => choose(item.value)} className={chip(period === item.value)}>
              {item.label}
            </button>
          ))}
        </div>
        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-2">
              From
              <input
                type="date"
                value={custom.from}
                max={custom.to}
                onChange={(event) => event.target.value && setParams({ from: event.target.value })}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
              />
            </label>
            <label className="flex items-center gap-2">
              to
              <input
                type="date"
                value={custom.to}
                min={custom.from}
                max={today()}
                onChange={(event) => event.target.value && setParams({ to: event.target.value })}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
              />
            </label>
          </div>
        )}
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {getErrorMessage(error)}
        </p>
      ) : !dashboard ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-busy>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-xl border border-gray-200 bg-gray-50" />
          ))}
        </div>
      ) : (
        <div className={clsx("space-y-5 sm:space-y-6 transition-opacity", isFetching && "opacity-70")}>
          <MoneyCards data={dashboard} />
          <StateCards data={dashboard} />

          <div className="grid gap-4 lg:grid-cols-2">
            <Section title={`Sales ${per}`}>
              <TrendChart
                title="What customers paid"
                kind="bar"
                labels={labels}
                longLabels={longLabels}
                format={money}
                series={[{ key: "sales", name: "Sales", color: BLUE, values: dashboard.trend.map((point) => point.sales) }]}
              />
            </Section>
            <Section title={`Profit and expenses ${per}`}>
              <TrendChart
                title="Net profit = profit − expenses"
                kind="line"
                labels={labels}
                longLabels={longLabels}
                format={money}
                series={[
                  { key: "profit", name: "Profit", color: BLUE, values: dashboard.trend.map((point) => point.profit) },
                  { key: "expenses", name: "Expenses", color: ORANGE, values: dashboard.trend.map((point) => point.expenses) },
                  { key: "net", name: "Net profit", color: AQUA, values: dashboard.trend.map((point) => point.netProfit) },
                ]}
              />
            </Section>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Section title="Sales by channel">
              <BarList
                empty="No sales in this period"
                format={money}
                items={dashboard.salesByChannel.map((row) => ({ key: row.channelId, label: row.name, value: row.sales, hint: `${row.count}` }))}
              />
            </Section>
            <Section title="Expenses by type" action={<Link href="/expenses" className="text-sm font-medium text-brand-700 hover:underline">Open</Link>}>
              <BarList
                empty="No expenses in this period"
                format={money}
                color={ORANGE}
                items={dashboard.expensesByType.map((row) => ({ key: row.typeId, label: row.name, value: row.total }))}
              />
            </Section>
            <Section title="Stock alerts" action={<Link href="/inventory" className="text-sm font-medium text-brand-700 hover:underline">Inventory</Link>}>
              <StockAlerts stock={dashboard.stock} />
            </Section>
          </div>

          <Section title="Most wished" action={<Link href="/wishlists" className="text-sm font-medium text-brand-700 hover:underline">Wishlists</Link>}>
            <p className="-mt-2 mb-3 text-xs text-gray-500">What customers ask for now (open wishlists), not only this period. Order the top ones.</p>
            <MostWished />
          </Section>

          <Section title="Best products by profit">
            {dashboard.topProducts.length ? (
              <div className="-mx-4 overflow-x-auto sm:mx-0">
                <table className="w-full min-w-[480px] text-sm">
                  <thead className="text-left text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-2 font-medium sm:px-2">Product</th>
                      <th className="px-2 py-2 text-right font-medium">Units</th>
                      <th className="px-2 py-2 text-right font-medium">Sold for</th>
                      <th className="px-4 py-2 text-right font-medium sm:px-2">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {dashboard.topProducts.map((row) => (
                      <tr key={row.variationId}>
                        <td className="px-4 py-2 text-gray-900 sm:px-2">
                          {row.productName}
                          {row.variationName && <span className="text-gray-500"> · {row.variationName}</span>}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">{row.units}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{money(row.sales)}</td>
                        <td className={clsx("px-4 py-2 text-right font-medium tabular-nums sm:px-2", row.profit < 0 ? "text-red-700" : "text-gray-900")}>{money(row.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-gray-400">No sales in this period</p>
            )}
            <p className="mt-3 text-xs text-gray-500">
              Without VAT. Also in this period: VAT {money(dashboard.money.vat)} · discounts given {money(dashboard.money.discounts)}.
            </p>
          </Section>
        </div>
      )}
    </div>
  );
}
