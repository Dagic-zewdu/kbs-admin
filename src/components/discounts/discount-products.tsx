"use client";

import clsx from "clsx";
import { Loader2, Package, Pencil, Percent, Search, Square } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FadeImage } from "@/components/ui/fade-image";
import { IconButton } from "@/components/ui/icon-button";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDate, formatPrice } from "@/lib/labels";
import { useEndProductDiscountMutation, useListProductDiscountsQuery } from "@/store/api/discounts.api";
import type { DiscountStatusFilter, ProductDiscount } from "@/types/discount";
import { Figures } from "./discounts-view";

const filters: { value: DiscountStatusFilter; label: string }[] = [
  { value: "running", label: "On discount" },
  { value: "finished", label: "Finished" },
  { value: "all", label: "All" },
];

const nameOf = (item: ProductDiscount) => [item.product.name, item.variation.name].filter(Boolean).join(" · ");

/** Products with some units on discount, and what was earned on the sold ones */
export function DiscountProducts({ onEdit, onNotice }: { onEdit: (variationId: string) => void; onNotice: (message: string) => void }) {
  const [status, setStatus] = useState<DiscountStatusFilter>("running");
  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim());
  const { page, limit, setPage, setLimit } = usePageParams();
  const { data, isLoading, isFetching, error } = useListProductDiscountsQuery({ page, limit, status, search });
  const result = data?.data;
  useKeepPageInRange(page, result, setPage);
  const [ending, setEnding] = useState<ProductDiscount | null>(null);
  const [end, endState] = useEndProductDiscountMutation();

  return (
    <div className="space-y-4">
      <Figures
        items={[
          { label: "Sold on discount", value: result ? `${result.summary.units} ${result.summary.units === 1 ? "unit" : "units"}` : "…" },
          { label: "Discount given", value: result ? formatPrice(result.summary.discount) : "…" },
          { label: "Sold for", value: result ? formatPrice(result.summary.sales) : "…" },
          { label: "Profit after discount", value: result ? formatPrice(result.summary.profit) : "…", isLoss: Boolean(result && result.summary.profit < 0) },
        ]}
      />
      <label className="relative block">
        <span className="sr-only">Search discount products</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
        <input
          type="search"
          value={searchText}
          onChange={(event) => {
            setSearchText(event.target.value);
            setPage(1);
          }}
          placeholder="Product or SKU"
          className="h-11 w-full rounded-lg border border-gray-300 bg-white pr-3 pl-9 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none"
        />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={status === item.value}
            onClick={() => {
              setStatus(item.value);
              setPage(1);
            }}
            className={clsx(
              "min-h-9 rounded-full border px-3 text-sm font-medium",
              status === item.value ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
            )}
          >
            {item.label} {result && <span className={status === item.value ? "text-white/80" : "text-gray-400"}>{result.counts[item.value]}</span>}
          </button>
        ))}
      </div>

      <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isFetching && !isLoading && <Loader2 className="absolute top-3 right-3 size-4 animate-spin text-brand-500" aria-label="Updating" />}
        {isLoading && <Loader2 className="mx-auto my-16 size-6 animate-spin text-brand-600" aria-label="Loading" />}
        {error && <p className="px-4 py-10 text-center text-sm text-red-600">{getErrorMessage(error)}</p>}
        {result && result.items.length === 0 && (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <Percent className="size-8 text-brand-300" aria-hidden />
            <p className="mt-3 text-sm font-medium text-gray-800">{search ? "Nothing matches" : status === "running" ? "Nothing is on discount now" : "No discounts here"}</p>
            <p className="mt-1 max-w-sm text-sm text-gray-500">Put some units of a product on discount here, or from its stock page.</p>
          </div>
        )}
        {result && result.items.length > 0 && (
          <>
            <ul className="divide-y divide-gray-100">
              {result.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 text-sm">
                  <div className="flex min-w-0 flex-1 basis-72 items-center gap-3">
                    {item.product.photoUrl ? (
                      <FadeImage src={item.product.photoUrl} className="size-12 shrink-0 rounded-lg border border-gray-200" />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50">
                        <Package className="size-5 text-gray-300" aria-hidden />
                      </span>
                    )}
                    <div className="min-w-0">
                      <Link href={`/inventory/${item.variation.id}`} className="font-medium break-words text-gray-900 hover:text-brand-700 hover:underline">
                        {nameOf(item)}
                      </Link>
                      <p className="text-gray-600">
                        <span className="text-gray-400 line-through">{formatPrice(item.normalPrice)}</span> <strong className="font-semibold text-gray-900">{formatPrice(item.price)}</strong>{" "}
                        <span className="text-xs">({item.type === "percent" ? `${item.value}%` : formatPrice(item.value)} off)</span>
                      </p>
                      <p className="text-xs break-words text-gray-500">{[item.reason, formatDate(item.createdAt), item.by].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                  <dl className="grid flex-1 basis-80 grid-cols-3 gap-3 tabular-nums">
                    <div>
                      <dt className="text-xs text-gray-500">Left</dt>
                      <dd className="font-semibold text-gray-900">
                        {item.status === "ended" ? "Ended" : item.status === "sold_out" ? "All sold" : `${item.left} of ${item.quantity}`}
                      </dd>
                      {item.unitProfit !== null && (
                        <dd className={clsx("text-xs", item.unitProfit < 0 ? "text-red-700" : "text-gray-500")}>
                          {item.unitProfit < 0 ? `loses ${formatPrice(-item.unitProfit)}` : `profit ${formatPrice(item.unitProfit)}`} each
                        </dd>
                      )}
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Sold</dt>
                      <dd className="font-semibold text-gray-900">{item.sold.units}</dd>
                      {item.sold.units > 0 && <dd className="text-xs text-gray-500">{formatPrice(item.sold.discount)} off</dd>}
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Profit</dt>
                      <dd className={clsx("font-semibold", item.sold.profit < 0 ? "text-red-700" : item.sold.units ? "text-emerald-700" : "text-gray-400")}>
                        {item.sold.units ? formatPrice(item.sold.profit) : "—"}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex w-20 justify-end gap-1">
                    {item.status === "running" && (
                      <>
                        {item.left > 0 && <IconButton icon={Pencil} label={`Change the discount of ${nameOf(item)}`} onClick={() => onEdit(item.variation.id)} />}
                        <IconButton icon={Square} label={`End the discount of ${nameOf(item)}`} onClick={() => setEnding(item)} />
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
          </>
        )}
      </section>

      <ConfirmDialog
        open={ending !== null}
        title={ending ? `End the discount of ${nameOf(ending)}?` : ""}
        description="The units left are sold at the normal price again. What was already sold doesn't change."
        confirmLabel="End discount"
        isLoading={endState.isLoading}
        error={getErrorMessage(endState.error) || undefined}
        onCancel={() => {
          endState.reset();
          setEnding(null);
        }}
        onConfirm={async () => {
          if (!ending) return;
          const ended = await end(ending.id);
          if (!ended.data) return;
          onNotice(`The discount of ${nameOf(ending)} ended.`);
          setEnding(null);
        }}
      />
    </div>
  );
}
