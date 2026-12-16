"use client";

import clsx from "clsx";
import { Loader2, Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatPrice, SHOP_TIME_ZONE, todayInShop } from "@/lib/labels";
import { useListDiscountSalesQuery } from "@/store/api/discounts.api";
import type { DiscountSale } from "@/types/discount";
import { Figures } from "./discounts-view";

const daysAgo = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TIME_ZONE }).format(new Date(Date.now() - days * 86_400_000));

type Period = "all" | "today" | "week" | "month" | "custom";
const periods: { value: Period; label: string }[] = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "week", label: "7 days" },
  { value: "month", label: "30 days" },
  { value: "custom", label: "Dates" },
];
const dateClasses = "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none";

const itemsText = (sale: DiscountSale) => sale.items.map((item) => `${item.quantity} × ${item.name}`).join(", ");
const kindText = (sale: DiscountSale) =>
  [sale.productDiscount > 0 && `${formatPrice(sale.productDiscount)} on discount products`, sale.agreedDiscount > 0 && `${formatPrice(sale.agreedDiscount)} agreed`].filter(Boolean).join(", ");

/** Every sale with a discount: the original price, what came off, and the profit left */
export function DiscountSales() {
  const [period, setPeriod] = useState<Period>("all");
  const [range, setRange] = useState(() => ({ from: daysAgo(7), to: todayInShop() }));
  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim());
  const { page, limit, setPage, setLimit } = usePageParams({ prefix: "sales" });
  const dates =
    period === "today"
      ? { from: todayInShop(), to: todayInShop() }
      : period === "week"
        ? { from: daysAgo(6), to: todayInShop() }
        : period === "month"
          ? { from: daysAgo(29), to: todayInShop() }
          : period === "custom"
            ? range
            : {};
  const { data, isLoading, isFetching, error } = useListDiscountSalesQuery({ page, limit, search, ...dates });
  const result = data?.data;
  useKeepPageInRange(page, result, setPage);
  const sum = result?.summary;

  return (
    <div className="space-y-4">
      <Figures
        items={[
          { label: "Original price", value: sum ? formatPrice(sum.original) : "…", hint: sum ? `${sum.sales} ${sum.sales === 1 ? "sale" : "sales"}` : undefined },
          {
            label: "Discount given",
            value: sum ? formatPrice(sum.discount) : "…",
            hint: sum && sum.productDiscount > 0 && sum.agreedDiscount > 0 ? `${formatPrice(sum.productDiscount)} on products, ${formatPrice(sum.agreedDiscount)} agreed` : undefined,
          },
          { label: "Sold for", value: sum ? formatPrice(sum.soldFor) : "…", hint: sum ? `cost ${formatPrice(sum.cost)}` : undefined },
          {
            label: "Profit after discount",
            value: sum ? formatPrice(sum.profit) : "…",
            hint: sum && sum.discount > 0 ? `${formatPrice(Math.round((sum.profit + sum.discount) * 100) / 100)} without it` : undefined,
            isLoss: Boolean(sum && sum.profit < 0),
          },
        ]}
      />
      <label className="relative block">
        <span className="sr-only">Search discount sales</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
        <input
          type="search"
          value={searchText}
          onChange={(event) => {
            setSearchText(event.target.value);
            setPage(1);
          }}
          placeholder="Sale number, customer or product"
          className="h-11 w-full rounded-lg border border-gray-300 bg-white pr-3 pl-9 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none"
        />
      </label>
      <div className="flex flex-wrap items-center gap-1.5">
        {periods.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={period === item.value}
            onClick={() => {
              setPeriod(item.value);
              setPage(1);
            }}
            className={clsx(
              "min-h-9 rounded-full border px-3 text-sm font-medium",
              period === item.value ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
            )}
          >
            {item.label}
          </button>
        ))}
        {period === "custom" && (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <input type="date" value={range.from} max={range.to} onChange={(event) => event.target.value && setRange({ ...range, from: event.target.value })} aria-label="From" className={dateClasses} />
            <span className="text-gray-500">to</span>
            <input type="date" value={range.to} min={range.from} max={todayInShop()} onChange={(event) => event.target.value && setRange({ ...range, to: event.target.value })} aria-label="To" className={dateClasses} />
          </span>
        )}
      </div>

      <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isFetching && !isLoading && <Loader2 className="absolute top-3 right-3 size-4 animate-spin text-brand-500" aria-label="Updating" />}
        {isLoading && <Loader2 className="mx-auto my-16 size-6 animate-spin text-brand-600" aria-label="Loading" />}
        {error && <p className="px-4 py-10 text-center text-sm text-red-600">{getErrorMessage(error)}</p>}
        {result && result.items.length === 0 && (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <ShoppingBag className="size-8 text-brand-300" aria-hidden />
            <p className="mt-3 text-sm font-medium text-gray-800">No sales with a discount here</p>
            <p className="mt-1 max-w-sm text-sm text-gray-500">Sales show here when a product was on discount, or when you agreed on a discount.</p>
          </div>
        )}
        {result && result.items.length > 0 && (
          <>
            {/* Phones: one card per sale */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {result.items.map((sale) => (
                <li key={sale.id}>
                  <Link href={`/sales/${sale.id}`} className="block space-y-1 px-4 py-3.5 text-sm hover:bg-gray-50">
                    <span className="flex justify-between gap-3">
                      <span className="font-medium text-gray-900">{sale.code}</span>
                      <span className="tabular-nums">
                        <span className="text-gray-400 line-through">{formatPrice(sale.original)}</span> <strong className="font-semibold text-gray-900">{formatPrice(sale.soldFor)}</strong>
                      </span>
                    </span>
                    <span className="block text-gray-600">{itemsText(sale)}</span>
                    <span className="flex justify-between gap-3 text-xs">
                      <span className="text-gray-500">Discount {formatPrice(sale.discount)}</span>
                      <span className={sale.profit < 0 ? "text-red-700" : "text-emerald-700"}>Profit {formatPrice(sale.profit)}</span>
                    </span>
                    <span className="block text-xs text-gray-500">{[formatDateTime(sale.soldAt), sale.customerName, ...sale.reasons].filter(Boolean).join(" · ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Sale</th>
                    <th className="px-3 py-3">Products</th>
                    <th className="px-3 py-3 text-right">Original</th>
                    <th className="px-3 py-3 text-right">Discount</th>
                    <th className="px-3 py-3 text-right">Sold for</th>
                    <th className="px-3 py-3 text-right">Cost</th>
                    <th className="px-4 py-3 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.items.map((sale) => (
                    <tr key={sale.id} className="align-top hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link href={`/sales/${sale.id}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
                          {sale.code}
                        </Link>
                        <span className="block text-xs text-gray-500">{formatDateTime(sale.soldAt)}</span>
                        {sale.customerName && <span className="block text-xs text-gray-500">{sale.customerName}</span>}
                      </td>
                      <td className="min-w-48 px-3 py-3 text-gray-700">
                        {itemsText(sale)}
                        {sale.reasons.length > 0 && <span className="block text-xs text-gray-500">{sale.reasons.join(" · ")}</span>}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-gray-600 tabular-nums">{formatPrice(sale.original)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        <span className="font-medium whitespace-nowrap text-brand-700">−{formatPrice(sale.discount)}</span>
                        <span className="block text-xs text-gray-500">{kindText(sale)}</span>
                      </td>
                      <td className="px-3 py-3 text-right font-medium whitespace-nowrap text-gray-900 tabular-nums">{formatPrice(sale.soldFor)}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-gray-600 tabular-nums">{formatPrice(sale.cost)}</td>
                      <td className={clsx("px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums", sale.profit < 0 ? "text-red-700" : "text-emerald-700")}>{formatPrice(sale.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
          </>
        )}
      </section>
    </div>
  );
}
