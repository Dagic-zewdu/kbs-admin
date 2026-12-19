"use client";

import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { formatDayRange, todayInShop } from "@/lib/labels";
import { ExpensesTab } from "./expenses-tab";
import { HealthTab } from "./health-tab";
import { LoansTab } from "./loans-tab";
import { MoneyOwedTab } from "./money-owed-tab";
import { ProductsTab } from "./products-tab";
import { SalesTab } from "./sales-tab";
import { SuppliersTab } from "./suppliers-tab";
import { CategoriesTab } from "./categories-tab";
import { DownloadReport } from "./download-report";

const tabs = [
  { value: "health", label: "Business health" },
  { value: "expenses", label: "Expenses" },
  { value: "loans", label: "Loans" },
  { value: "products", label: "Products" },
  { value: "sales", label: "Sales" },
  { value: "money", label: "Money owed" },
  { value: "suppliers", label: "Suppliers" },
  { value: "categories", label: "Categories and brands" },
] as const;
type Tab = (typeof tabs)[number]["value"];

const periods = [
  { value: "month", label: "This month" },
  { value: "last", label: "Last month" },
  { value: "3m", label: "3 months" },
  { value: "12m", label: "12 months" },
  { value: "custom", label: "Dates" },
] as const;
type Period = (typeof periods)[number]["value"];

/** "2026-12" + n months */
const addMonths = (month: string, months: number) => {
  const [year, value] = month.split("-").map(Number);
  const index = year * 12 + (value - 1) + months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
};
const lastDay = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);

const rangeOf = (period: Period, custom: { from: string | null; to: string | null }) => {
  const today = todayInShop();
  const month = today.slice(0, 7);
  if (period === "last") return { from: `${addMonths(month, -1)}-01`, to: lastDay(addMonths(month, -1)) };
  if (period === "3m") return { from: `${addMonths(month, -2)}-01`, to: today };
  if (period === "12m") return { from: `${addMonths(month, -11)}-01`, to: today };
  if (period === "custom" && custom.from && custom.to && custom.from <= custom.to) return { from: custom.from, to: custom.to };
  return { from: `${month}-01`, to: today };
};

const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );
const dateClasses = "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none";

/** Is the business making money, and why: four reports of one period */
export function ReportsView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab = (tabs.find((item) => item.value === params.get("tab"))?.value ?? "health") as Tab;
  const period = (periods.find((item) => item.value === params.get("period"))?.value ?? "month") as Period;
  const range = rangeOf(period, { from: params.get("from"), to: params.get("to") });

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Reports"
        titleNote={tab === "money" ? `now, ${formatDayRange(todayInShop(), todayInShop())}` : formatDayRange(range.from, range.to)}
        description="Is the business making money, and why. Each number is compared with the period before."
        actions={<DownloadReport tab={tab} tabLabel={tabs.find((item) => item.value === tab)!.label} range={range} />}
      />

      <div className="space-y-3">
        <div role="tablist" aria-label="Reports" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-4 sm:mx-0 sm:px-0">
          {tabs.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setParams({ tab: item.value === "health" ? null : item.value })}
              className={clsx(
                "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap",
                tab === item.value ? "border-brand-600 text-brand-700" : "border-transparent text-gray-600 hover:text-gray-900",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className={clsx("scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0", tab === "money" && "hidden")}>
          {periods.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={period === item.value}
              onClick={() => setParams(item.value === "custom" ? { period: "custom", from: range.from, to: range.to } : { period: item.value === "month" ? null : item.value, from: null, to: null })}
              className={chip(period === item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {period === "custom" && tab !== "money" && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <input type="date" value={range.from} max={range.to} onChange={(event) => event.target.value && setParams({ from: event.target.value })} aria-label="From" className={dateClasses} />
            <span className="text-gray-500">to</span>
            <input type="date" value={range.to} min={range.from} max={todayInShop()} onChange={(event) => event.target.value && setParams({ to: event.target.value })} aria-label="To" className={dateClasses} />
          </div>
        )}
      </div>

      {tab === "health" && <HealthTab range={range} />}
      {tab === "expenses" && <ExpensesTab range={range} />}
      {tab === "loans" && <LoansTab range={range} />}
      {tab === "products" && <ProductsTab range={range} />}
      {tab === "sales" && <SalesTab range={range} />}
      {tab === "money" && <MoneyOwedTab />}
      {tab === "suppliers" && <SuppliersTab range={range} />}
      {tab === "categories" && <CategoriesTab range={range} />}
    </div>
  );
}
