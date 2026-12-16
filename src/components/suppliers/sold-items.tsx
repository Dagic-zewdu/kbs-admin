"use client";

import clsx from "clsx";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Pagination } from "@/components/ui/pagination";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatDay, formatPrice } from "@/lib/labels";
import { useListSupplierSoldItemsQuery } from "@/store/api/suppliers.api";
import { PayBar, PayCheckbox, PayToolbar, usePaySelection, type PaidFilter } from "./pay-selection";
import { PaymentBadge } from "./payment-badge";

const filters = { all: "All", owe: "We owe", paid: "Paid" };
const empty = {
  all: "Nothing from this supplier was sold yet.",
  owe: "We owe nothing for sold items.",
  paid: "No sold items are paid yet.",
};

/** What was sold from this supplier and what we still owe for it, per delivery */
export function SoldItems({ id, supplierName, onPaid }: { id: string; supplierName: string; onPaid: (message: string) => void }) {
  const { page, limit, setPage, setLimit } = usePageParams({ prefix: "sold", defaultLimit: 20 });
  const [filter, setFilter] = useState<PaidFilter>("all");
  const { data, isLoading, error } = useListSupplierSoldItemsQuery({ id, page, limit, filter });
  useKeepPageInRange(page, data?.data, setPage);
  const result = data?.data;
  const selection = usePaySelection(result?.items ?? []);
  if (isLoading) return <Loader2 className="mx-auto my-10 size-5 animate-spin text-brand-600" aria-label="Loading" />;
  if (!result) return <p className="px-4 py-8 text-center text-sm text-red-600">{getErrorMessage(error)}</p>;

  return (
    <>
      <dl className="grid grid-cols-3 gap-3 border-b border-gray-100 px-4 py-3 text-sm">
        {[
          { label: "Sold, at cost", value: result.summary.total },
          { label: "Paid for sold", value: result.summary.paid },
          { label: "We owe for sold", value: result.summary.owed, isOwed: result.summary.owed > 0 },
        ].map((item) => (
          <div key={item.label}>
            <dt className="text-xs text-gray-500">{item.label}</dt>
            <dd className={clsx("font-semibold", item.isOwed ? "text-amber-800" : "text-gray-900")}>{formatPrice(item.value)}</dd>
          </div>
        ))}
      </dl>
      <PayToolbar
        selection={selection}
        filter={filter}
        filters={filters}
        onFilter={(value) => {
          setFilter(value);
          setPage(1);
        }}
      />
      {!result.items.length && <p className="px-4 py-8 text-center text-sm text-gray-500">{empty[filter]}</p>}
      <ul className="divide-y divide-gray-100">
        {result.items.map((item) => {
          const name = [item.product.name, item.variation.name].filter(Boolean).join(" · ");
          return (
            <li key={item.id} className={clsx("flex items-center gap-3 px-4 py-3 text-sm", selection.has(item.id) && "bg-brand-50/60")}>
              <PayCheckbox selection={selection} row={item} label={name} />
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <Link href={`/inventory/${item.variation.id}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
                    {name}
                  </Link>
                  <p className="text-xs text-gray-500">
                    {item.quantitySold} of {item.quantityReceived} sold · {item.quantitySold} × {formatPrice(item.unitCost)} = {formatPrice(item.total)}
                  </p>
                  <p className="text-xs text-gray-500">
                    Received {formatDay(item.receivedDate)} · last sold {formatDateTime(item.lastSoldAt)}
                  </p>
                </div>
                <PaymentBadge payment={{ ...item, payByDate: null, isOverdue: false }} />
              </div>
            </li>
          );
        })}
      </ul>
      <PayBar selection={selection} supplierId={id} supplierName={supplierName} payFor="sold" onPaid={onPaid} />
      <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
    </>
  );
}
