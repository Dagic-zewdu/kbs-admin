"use client";

import clsx from "clsx";
import { ChevronRight, HandCoins, Loader2, Phone, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay, formatDayRange, formatPrice } from "@/lib/labels";
import { useListLendersQuery } from "@/store/api/loans.api";
import type { Lender, LenderStatusFilter } from "@/types/loan";
import { AddLenderDialog, LoanEntryDialog } from "./loan-dialogs";

const statusFilters: { value: LenderStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "We owe" },
  { value: "paid", label: "Paid back" },
];

const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );

/** People who lent us money: what we borrowed, paid back and still owe */
export function LoansView() {
  const router = useRouter();
  const params = useSearchParams();
  const deleted = params.get("deleted");
  const [searchText, setSearchText] = useState("");
  const [status, setStatus] = useState<LenderStatusFilter>("all");
  const [isAdding, setIsAdding] = useState(false);
  const [paying, setPaying] = useState<Lender | null>(null);
  const [notice, setNotice] = useState("");
  const { page, limit, setPage, setLimit } = usePageParams();
  const search = useDebouncedValue(searchText.trim());
  const { data, isLoading, isFetching, error } = useListLendersQuery({ page, limit, status, search });
  const result = data?.data;
  useKeepPageInRange(page, result, setPage);
  const sum = result?.summary;
  const month = sum?.thisMonth;

  const addButton = (
    <button
      type="button"
      onClick={() => setIsAdding(true)}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 sm:h-10"
    >
      <Plus className="size-4" aria-hidden /> Add lender
    </button>
  );
  const payButton = (lender: Lender) =>
    lender.owed > 0 && (
      <button
        type="button"
        onClick={() => setPaying(lender)}
        className="h-9 shrink-0 rounded-lg border border-brand-200 px-3 text-sm font-medium text-brand-700 hover:bg-brand-50"
      >
        Pay back
      </button>
    );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Loans" description="People who lent the shop money, what we still owe them, and what we paid back from the profit." actions={addButton} />
      {deleted && <Alert type="success">{deleted} was deleted.</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">We owe</dt>
          <dd className={clsx("mt-1 text-lg font-semibold", sum?.owed ? "text-amber-800" : "text-gray-900")}>{sum ? formatPrice(sum.owed) : "…"}</dd>
          {sum && <dd className="mt-0.5 text-xs text-gray-500">{sum.lendersOwed === 1 ? "1 lender" : `${sum.lendersOwed} lenders`}</dd>}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">Borrowed · paid back</dt>
          <dd className="mt-1 text-lg font-semibold text-gray-900">{sum ? formatPrice(sum.borrowed) : "…"}</dd>
          {sum && <dd className="mt-0.5 text-xs text-gray-500">{formatPrice(sum.repaid)} paid back</dd>}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">Paid back this month</dt>
          <dd className="mt-1 text-lg font-semibold text-gray-900">{month ? formatPrice(month.repaid) : "…"}</dd>
          {month && <dd className="mt-0.5 text-xs text-gray-500">{formatDayRange(month.from, month.to)}</dd>}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">Net profit this month</dt>
          <dd className={clsx("mt-1 text-lg font-semibold", month && month.netProfit < 0 ? "text-red-700" : "text-emerald-700")}>{month ? formatPrice(month.netProfit) : "…"}</dd>
          <dd className="mt-0.5 text-xs text-gray-500">Paid sales − expenses: what loans are paid from</dd>
        </div>
      </dl>

      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">Search lenders</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            type="search"
            value={searchText}
            onChange={(event) => (setSearchText(event.target.value), setPage(1))}
            placeholder="Name or phone"
            className="h-11 w-full rounded-lg border border-gray-300 bg-white pr-3 pl-9 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none"
          />
        </label>
        <div className="flex gap-1.5">
          {statusFilters.map((item) => (
            <button key={item.value} type="button" aria-pressed={status === item.value} onClick={() => (setStatus(item.value), setPage(1))} className={chip(status === item.value)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isFetching && !isLoading && <Loader2 className="absolute top-3 right-3 size-4 animate-spin text-brand-500" aria-label="Updating" />}
        {isLoading && <Loader2 className="mx-auto my-16 size-6 animate-spin text-brand-600" aria-label="Loading" />}
        {error && <p className="px-4 py-10 text-center text-sm text-red-600">{getErrorMessage(error)}</p>}
        {result && result.items.length === 0 && (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <HandCoins className="size-8 text-brand-300" aria-hidden />
            <p className="mt-3 text-sm font-medium text-gray-800">{search || status !== "all" ? "No lender found" : "No loans yet"}</p>
            <p className="mt-1 max-w-sm text-sm text-gray-500">Add the people who lent the shop money, with how much. Then record what you pay back.</p>
            <div className="mt-5">{addButton}</div>
          </div>
        )}
        {result && result.items.length > 0 && (
          <>
            {/* Phones: one card per lender */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {result.items.map((lender) => (
                <li key={lender.id} className="flex items-center gap-3 px-4 py-3.5">
                  <Link href={`/loans/${lender.id}`} className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-gray-900">{lender.name}</span>
                    <span className="block truncate text-sm text-gray-500">
                      Borrowed {formatPrice(lender.borrowed)} · paid back {formatPrice(lender.repaid)}
                    </span>
                    <span className={clsx("block text-sm font-semibold", lender.owed > 0 ? "text-amber-800" : "text-emerald-700")}>
                      {lender.owed > 0 ? `We owe ${formatPrice(lender.owed)}` : "Paid back"}
                    </span>
                  </Link>
                  {payButton(lender)}
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Lender</th>
                    <th className="px-3 py-3 text-right">Borrowed</th>
                    <th className="px-3 py-3 text-right">Paid back</th>
                    <th className="px-3 py-3 text-right">We owe</th>
                    <th className="px-3 py-3">Last paid back</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.items.map((lender) => (
                    <tr key={lender.id} className="cursor-pointer hover:bg-gray-50" onClick={() => router.push(`/loans/${lender.id}`)}>
                      <td className="px-4 py-3">
                        <Link href={`/loans/${lender.id}`} onClick={(event) => event.stopPropagation()} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
                          {lender.name}
                        </Link>
                        {lender.phone && (
                          <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                            <Phone className="size-3" aria-hidden /> {lender.phone}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{formatPrice(lender.borrowed)}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{formatPrice(lender.repaid)}</td>
                      <td className={clsx("px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums", lender.owed > 0 ? "text-amber-800" : "text-emerald-700")}>
                        {lender.owed > 0 ? formatPrice(lender.owed) : "Paid back"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-gray-600">{lender.lastRepaidOn ? formatDay(lender.lastRepaidOn) : "—"}</td>
                      <td className="px-4 py-3 text-right" onClick={(event) => event.stopPropagation()}>
                        <span className="inline-flex items-center gap-2">
                          {payButton(lender)}
                          <ChevronRight className="size-4 text-gray-300" aria-hidden />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
          </>
        )}
      </section>

      {isAdding && <AddLenderDialog onClose={() => setIsAdding(false)} onDone={(lender) => router.push(`/loans/${lender.id}?new=1`)} />}
      {paying && <LoanEntryDialog lender={paying} kind="repaid" onClose={() => setPaying(null)} onDone={(message) => (setPaying(null), setNotice(message))} />}
    </div>
  );
}
