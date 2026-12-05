"use client";

import clsx from "clsx";
import { ClipboardList, Loader2, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/labels";
import { useListOrdersQuery, type ListOrdersArgs } from "@/store/api/orders.api";
import { formatMoney } from "./money";
import { ProfitText } from "./supplier-price";
import { OrderDialog } from "./order-dialog";
import { OrderStatusBadge } from "./status-badge";

const FILTERS: { value: ListOrdersArgs["status"]; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "ordered", label: "Ordered" },
  { value: "partly_received", label: "Partly arrived" },
  { value: "received", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );

/** Orders to suppliers, newest first, with what they add up to */
export function OrdersView() {
  const router = useRouter();
  const deleted = useSearchParams().get("deleted");
  const [status, setStatus] = useState<ListOrdersArgs["status"]>("open");
  const [searchText, setSearchText] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const { page, limit, setPage, setLimit } = usePageParams({ defaultLimit: 20 });
  const search = useDebouncedValue(searchText.trim());
  const { data, isLoading, isFetching, error } = useListOrdersQuery({ page, limit, status, search: search || undefined });
  useKeepPageInRange(page, data?.data, setPage);
  const result = data?.data;
  const filterLabel = FILTERS.find((filter) => filter.value === status)?.label.toLowerCase();

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Supplier orders"
        description="What you order from suppliers, with prices in birr or dollars. Download it as PDF or CSV for the supplier."
        actions={
          <Button type="button" onClick={() => setIsCreating(true)}>
            <Plus className="size-4" aria-hidden /> New order
          </Button>
        }
      />
      {deleted && <Alert type="success">{deleted} deleted.</Alert>}

      {/* Totals at the top */}
      {result && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-sm text-gray-500">Total of {status === "all" ? "all" : filterLabel} orders</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{formatMoney(result.totals.total)}</dd>
            {result.totals.hostess > 0 && <dd className="mt-0.5 text-xs text-gray-500">With {formatMoney(result.totals.hostess)} hostess price</dd>}
            {status === "all" && <dd className="mt-0.5 text-xs text-gray-500">Cancelled orders not counted</dd>}
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-sm text-gray-500">Priced in dollars</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{formatMoney(result.totals.usd, "USD")}</dd>
            <dd className="mt-0.5 text-xs text-gray-500">Part of the total, at each order&apos;s rate</dd>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-sm text-gray-500">Supplier profit</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              <ProfitText value={result.totals.supplierProfit} />
            </dd>
            <dd className="mt-0.5 text-xs text-gray-500">
              {result.totals.supplierPriced ? `From ${result.totals.supplierPriced} products with a supplier price` : "No supplier prices yet"}
            </dd>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-sm text-gray-500">Orders</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{result.total}</dd>
          </div>
        </dl>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={status === filter.value}
              onClick={() => {
                setStatus(filter.value);
                setPage(1);
              }}
              className={chip(status === filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <label className="relative ml-auto w-full sm:w-72">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value);
              setPage(1);
            }}
            placeholder="Number, name, supplier or product"
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pr-3 pl-9 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none"
          />
        </label>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <Loader2 className="mx-auto my-12 size-6 animate-spin text-brand-600" aria-label="Loading" />
        ) : !result ? (
          <p className="py-12 text-center text-sm text-red-600">{getErrorMessage(error)}</p>
        ) : result.items.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <ClipboardList className="mx-auto size-8 text-gray-300" aria-hidden />
            <p className="mt-2 text-sm text-gray-600">{search || status !== "all" ? "No order matches." : "No orders yet."}</p>
            <Button type="button" variant="secondary" className="mt-4" onClick={() => setIsCreating(true)}>
              <Plus className="size-4" aria-hidden /> New order
            </Button>
          </div>
        ) : (
          <ul className={clsx("divide-y divide-gray-100", isFetching && "opacity-60")}>
            {result.items.map((order) => (
              <li key={order.id}>
                <Link href={`/orders/${order.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-gray-50">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-gray-900">
                      <span className="tabular-nums">{order.code}</span>
                      {order.name && <span className="break-words">· {order.name}</span>}
                      <OrderStatusBadge status={order.status} />
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {[order.supplier?.name ?? "No supplier", `${order.lineCount} ${order.lineCount === 1 ? "product" : "products"}, ${order.units} units`, order.arrivedLines > 0 && `${order.arrivedLines} of ${order.lineCount} arrived`, formatDateTime(order.orderedAt ?? order.createdAt)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-gray-900">{formatMoney(order.totals.total)}</p>
                    {order.totals.hostess > 0 && <p className="text-xs text-gray-500">with hostess {formatMoney(order.totals.hostess)}</p>}
                    {order.totals.supplierPriced > 0 && (
                      <p className="text-xs text-gray-500">
                        supplier profit <ProfitText value={order.totals.supplierProfit} />
                      </p>
                    )}
                    {order.totals.usd > 0 && <p className="text-xs text-gray-500">{formatMoney(order.totals.usd, "USD")} in dollars</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {result && result.total > 0 && (
          <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
        )}
      </section>

      {isCreating && <OrderDialog onClose={() => setIsCreating(false)} onDone={(id) => router.push(`/orders/${id}`)} />}
    </div>
  );
}
