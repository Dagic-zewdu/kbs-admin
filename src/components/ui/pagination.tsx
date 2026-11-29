"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useEffect } from "react";
import { PAGE_SIZES } from "@/hooks/use-page-params";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  /** Shows "Show 10 / 20 / 50 / 100" */
  onLimitChange?: (limit: number) => void;
}

const buttonClasses = "flex size-10 items-center justify-center rounded-lg border border-gray-200 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40 sm:size-8";

export function Pagination({ page, totalPages, total, limit, onPageChange, onLimitChange }: PaginationProps) {
  const lastPage = Math.max(totalPages, 1);
  const firstItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, total);

  // A page past the end (fewer items now, or an old link): go to the last one
  useEffect(() => {
    if (total > 0 && page > lastPage) onPageChange(lastPage);
  }, [page, lastPage, total, onPageChange]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <p>
          <span className="font-medium text-gray-900">{firstItem}</span>–<span className="font-medium text-gray-900">{lastItem}</span> of{" "}
          <span className="font-medium text-gray-900">{total}</span>
        </p>
        {onLimitChange && (
          <label className="flex items-center gap-2">
            <span>Show</span>
            <select
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
              className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm text-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none sm:h-8"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span className="hidden sm:inline">per page</span>
          </label>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" onClick={() => onPageChange(1)} disabled={page <= 1} className={`${buttonClasses} hidden sm:flex`} aria-label="First page">
          <ChevronsLeft className="size-4" />
        </button>
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} className={buttonClasses} aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </button>
        <span className="px-1 whitespace-nowrap tabular-nums">
          <span className="hidden sm:inline">Page </span>
          {Math.min(page, lastPage)} / {lastPage}
        </span>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= lastPage} className={buttonClasses} aria-label="Next page">
          <ChevronRight className="size-4" />
        </button>
        <button type="button" onClick={() => onPageChange(lastPage)} disabled={page >= lastPage} className={`${buttonClasses} hidden sm:flex`} aria-label="Last page">
          <ChevronsRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
