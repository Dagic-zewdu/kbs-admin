"use client";

import clsx from "clsx";
import { Heart, Loader2, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/labels";
import { useListWishlistsQuery } from "@/store/api/wishlists.api";
import type { WishlistStatus } from "@/types/wishlist";
import { WishlistOrderBadge, WishlistStatusBadge } from "./status-badge";
import { WishlistDialog } from "./wishlist-dialog";

const FILTERS: { value: "all" | WishlistStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "all", label: "All" },
  { value: "ordered", label: "All ordered" },
  { value: "closed", label: "Closed" },
];

const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );

/** Wishlists: folders of the products customers asked for */
export function WishlistsView() {
  const router = useRouter();
  const [status, setStatus] = useState<"all" | WishlistStatus>("open");
  const [searchText, setSearchText] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const { page, limit, setPage, setLimit } = usePageParams({ defaultLimit: 20 });
  const search = useDebouncedValue(searchText.trim());
  const { data, isLoading, isFetching, error } = useListWishlistsQuery({ page, limit, status, search: search || undefined });
  useKeepPageInRange(page, data?.data, setPage);
  const result = data?.data;

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Wishlists"
        description="Products customers ask for. Count every ask, see what is wished most, then order it."
        actions={
          <Button type="button" onClick={() => setIsCreating(true)}>
            <Plus className="size-4" aria-hidden /> New wishlist
          </Button>
        }
      />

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
          <span className="sr-only">Search wishlists</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value);
              setPage(1);
            }}
            placeholder="Search a wishlist or product"
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pr-3 pl-9 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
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
            <Heart className="mx-auto size-8 text-gray-300" aria-hidden />
            <p className="mt-2 text-sm text-gray-600">{search || status !== "all" ? "No wishlist matches." : "No wishlists yet."}</p>
            <Button type="button" variant="secondary" className="mt-4" onClick={() => setIsCreating(true)}>
              <Plus className="size-4" aria-hidden /> New wishlist
            </Button>
          </div>
        ) : (
          <ul className={clsx("divide-y divide-gray-100", isFetching && "opacity-60")}>
            {result.items.map((wishlist) => (
              <li key={wishlist.id}>
                <Link href={`/wishlists/${wishlist.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-gray-50">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-gray-900">
                      <span className="break-words">{wishlist.name}</span>
                      <WishlistStatusBadge status={wishlist.status} />
                      <WishlistOrderBadge ordered={wishlist.orderedCount} total={wishlist.itemCount} />
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {[wishlist.note, `changed ${formatDateTime(wishlist.updatedAt)}`, wishlist.by && `by ${wishlist.by}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <p className="text-sm text-gray-600 tabular-nums">
                    <strong className="font-semibold text-gray-900">{wishlist.itemCount}</strong> {wishlist.itemCount === 1 ? "product" : "products"} ·{" "}
                    <strong className="font-semibold text-gray-900">{wishlist.totalAsked}</strong> asked
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {result && result.total > 0 && (
          <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
        )}
      </section>

      {isCreating && <WishlistDialog onClose={() => setIsCreating(false)} onDone={(id) => router.push(`/wishlists/${id}`)} />}
    </div>
  );
}
