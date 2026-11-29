"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect } from "react";

/** Page sizes offered under every list */
export const PAGE_SIZES = [10, 20, 50, 100];

/**
 * The page and page size of a list, kept in the address (?page=2&limit=50),
 * so a refresh, a shared link or Back opens the same page.
 * Two lists on one page use a prefix: ?deliveriesPage=2&paymentsPage=3.
 */
export function usePageParams({ prefix = "", defaultLimit = 20 }: { prefix?: string; defaultLimit?: number } = {}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const pageKey = prefix ? `${prefix}Page` : "page";
  const limitKey = prefix ? `${prefix}Limit` : "limit";

  const page = Math.max(1, Number.parseInt(params.get(pageKey) ?? "1", 10) || 1);
  const askedLimit = Number.parseInt(params.get(limitKey) ?? "", 10);
  const limit = PAGE_SIZES.includes(askedLimit) ? askedLimit : defaultLimit;

  const update = useCallback(
    (changes: Record<string, number | null>) => {
      // From the live address, so other values (filters, ?deleted=) are kept
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) next.delete(key);
        else next.set(key, String(value));
      }
      const query = next.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      if (url !== `${window.location.pathname}${window.location.search}`) router.replace(url, { scroll: false });
    },
    [pathname, router],
  );

  /** Page 1 is left out of the address */
  const setPage = useCallback((value: number) => update({ [pageKey]: value > 1 ? value : null }), [update, pageKey]);
  /** A new page size starts again on page 1 */
  const setLimit = useCallback((value: number) => update({ [limitKey]: value === defaultLimit ? null : value, [pageKey]: null }), [update, limitKey, pageKey, defaultLimit]);

  return { page, limit, setPage, setLimit };
}

/** A page past the end (old link, fewer items now) goes to the last page, also when that page shows nothing */
export function useKeepPageInRange(page: number, result: { total: number; totalPages: number } | undefined, setPage: (page: number) => void) {
  useEffect(() => {
    if (!result || result.total === 0) return;
    const last = Math.max(result.totalPages, 1);
    if (page > last) setPage(last);
  }, [page, result, setPage]);
}
