"use client";

import clsx from "clsx";
import { Loader2, Package, Sparkles } from "lucide-react";
import Link from "next/link";
import { getErrorMessage } from "@/lib/api-error";
import { useMostWishedQuery } from "@/store/api/wishlists.api";

/** Dashboard: what customers ask for most right now (open wishlists), so it can be ordered */
export function MostWished() {
  const { data, isLoading, error } = useMostWishedQuery(5);
  const items = data?.data ?? [];
  if (isLoading) return <Loader2 className="mx-auto my-6 size-5 animate-spin text-brand-600" aria-label="Loading" />;
  if (!data) return <p className="py-6 text-center text-sm text-red-600">{getErrorMessage(error)}</p>;
  if (!items.length)
    return (
      <p className="py-6 text-center text-sm text-gray-400">
        Nothing wished yet.{" "}
        <Link href="/wishlists" className="font-medium text-brand-700 hover:underline">
          Start a wishlist
        </Link>
      </p>
    );
  const top = items[0].asked;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.variation?.id ?? `new-${item.name}`} className="flex items-center gap-3">
          {item.photo?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.photo.url} alt="" className="size-10 shrink-0 rounded-md border border-gray-200 object-cover" />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400">
              {item.isNew ? <Sparkles className="size-4" aria-hidden /> : <Package className="size-4" aria-hidden />}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <Link href={`/wishlists/${item.wishlists[0]?.id ?? ""}`} className="truncate font-medium text-gray-900 hover:text-brand-700 hover:underline">
                {item.name}
              </Link>
              <span className="shrink-0 font-semibold text-gray-900 tabular-nums">
                {item.asked} <span className="font-normal text-gray-500">asked</span>
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-gray-100">
              <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.max(4, (item.asked / top) * 100)}%` }} />
            </div>
            <p className="mt-1 truncate text-xs text-gray-500">
              <span className={clsx("font-medium", item.isNew ? "text-brand-700" : item.onHand ? "text-emerald-700" : "text-red-700")}>
                {item.isNew ? "New product" : item.onHand ? `${item.onHand} in stock` : "Out of stock"}
              </span>
              {item.wishlists.length > 1 ? ` · on ${item.wishlists.length} wishlists` : ` · ${item.wishlists[0]?.name ?? ""}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

