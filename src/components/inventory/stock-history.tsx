"use client";

import clsx from "clsx";
import { Loader2 } from "lucide-react";
import { Pagination } from "@/components/ui/pagination";
import { usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/labels";
import { useListMovementsQuery } from "@/store/api/inventory.api";
import type { MovementFilter, StockMovement } from "@/types/inventory";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const movementLabels: Record<StockMovement["type"], string> = {
  received: "Received",
  sold: "Sold",
  damaged: "Damaged or lost",
  returned: "Returned",
  corrected: "Counted again",
};

const filters: { value: MovementFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "received", label: "Added" },
  { value: "sold", label: "Sold" },
  { value: "damaged", label: "Taken out" },
  { value: "returned", label: "Returned" },
  { value: "corrected", label: "Counted again" },
];
const isFilter = (value: string | null): value is MovementFilter => filters.some((item) => item.value === value);

/** Everything that happened to a variation's stock, newest first, a page at a time. Page and filter are in the address. */
export function StockHistory({ variationId }: { variationId: string }) {
  const { page, limit, setPage, setLimit } = usePageParams({ prefix: "history", defaultLimit: 20 });
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked = params.get("historyType");
  const type: MovementFilter = isFilter(asked) ? asked : "all";
  const { data, isLoading, isFetching, error } = useListMovementsQuery({ variationId, page, limit, type });
  const result = data?.data;

  const choose = (value: MovementFilter) => {
    const next = new URLSearchParams(window.location.search);
    if (value === "all") next.delete("historyType");
    else next.set("historyType", value);
    next.delete("historyPage");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
        <h2 className="text-base font-semibold text-gray-900">
          History {result && <span className="font-normal text-gray-500">({result.total})</span>}
        </h2>
        {isFetching && !isLoading && <Loader2 className="size-4 animate-spin text-brand-500" aria-label="Updating" />}
      </div>
      <div className="scrollbar-none flex gap-2 overflow-x-auto px-4 pt-3" role="group" aria-label="Show">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={type === item.value}
            onClick={() => choose(item.value)}
            className={clsx(
              "min-h-9 shrink-0 whitespace-nowrap rounded-full border px-3 text-sm font-medium",
              type === item.value ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLoading && <Loader2 className="mx-auto my-10 size-5 animate-spin text-brand-600" aria-label="Loading" />}
      {error && <p className="px-4 py-6 text-sm text-red-600">{getErrorMessage(error)}</p>}
      {result && result.items.length === 0 && <p className="px-4 py-6 text-sm text-gray-500">{type === "all" ? "Nothing yet." : "Nothing of this kind."}</p>}
      {result && result.items.length > 0 && (
        <>
          <ul className={clsx("mt-2 divide-y divide-gray-100", isFetching && "opacity-60")}>
            {result.items.map((movement) => (
              <li key={movement.id} className="flex justify-between gap-4 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-gray-900">{movement.reasonLabel ?? movementLabels[movement.type]}</p>
                  <p className="break-words text-xs text-gray-500">
                    {[formatDateTime(movement.createdAt), movement.by, movement.batchNumber && `batch ${movement.batchNumber}`, movement.reason].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={clsx("font-semibold", movement.quantity < 0 ? "text-red-700" : "text-emerald-700")}>
                    {movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}
                  </p>
                  <p className="text-xs text-gray-500">{movement.quantityAfter} left</p>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
        </>
      )}
    </section>
  );
}
