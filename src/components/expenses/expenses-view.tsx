"use client";

import clsx from "clsx";
import { ImageIcon, Loader2, Plus, Search, Trash2, Wallet } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay, formatPrice, todayInShop } from "@/lib/labels";
import { useDeleteExpenseMutation, useGetNetProfitQuery, useListExpenseTypesQuery, useListExpensesQuery } from "@/store/api/expenses.api";
import { expenseKindLabels, type Expense } from "@/types/expense";
import { Combobox } from "@/components/ui/combobox";
import { ExpenseDialog } from "./expense-dialog";

type Range = "today" | "yesterday" | "month" | "custom" | "all";

const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );
const dateInput = "h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm focus:border-brand-500 focus:outline-none";

const shift = (day: string, by: number) => {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + by);
  return date.toISOString().slice(0, 10);
};

const rangeOf = (range: Range, custom: { from: string; to: string }) => {
  const today = todayInShop();
  if (range === "today") return { from: today, to: today };
  if (range === "yesterday") return { from: shift(today, -1), to: shift(today, -1) };
  if (range === "month") return { from: `${today.slice(0, 8)}01`, to: today };
  if (range === "custom") return { from: custom.from || undefined, to: custom.to || undefined };
  return { from: undefined, to: undefined };
};

const rangeLabels: Record<Range, string> = { today: "Today", yesterday: "Yesterday", month: "This month", custom: "Pick days", all: "All" };

function Stat({ label, value, tone, hint }: { label: string; value: string; tone?: "good" | "bad" | "muted"; hint?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className={clsx("mt-1 text-lg font-semibold", tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-700" : "text-gray-900")}>{value}</dd>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

/** Money spent, and the profit left after it */
export function ExpensesView() {
  const [range, setRange] = useState<Range>("today");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [typeIds, setTypeIds] = useState<string[]>([]);
  const [kind, setKind] = useState<"all" | "business" | "owner">("all");
  const [searchText, setSearchText] = useState("");
  const [editing, setEditing] = useState<Expense | null | "new">(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [notice, setNotice] = useState("");
  const { page, limit, setPage, setLimit } = usePageParams({ defaultLimit: 20 });
  const search = useDebouncedValue(searchText.trim());
  const { from, to } = rangeOf(range, custom);
  const { data, isLoading, isFetching, error } = useListExpensesQuery({
    page,
    limit,
    from,
    to,
    typeId: typeIds.length ? typeIds.join(",") : undefined,
    kind,
    search: search || undefined,
  });
  useKeepPageInRange(page, data?.data, setPage);
  // "All": from the first day there could be sales
  const net = useGetNetProfitQuery({ from: from ?? "2020-01-01", to: to ?? todayInShop() }, { refetchOnMountOrArgChange: true });
  const { data: typesData } = useListExpenseTypesQuery({ all: true });
  const [remove, removeState] = useDeleteExpenseMutation();
  const result = data?.data;
  const profit = net.data?.data;
  const filtersOn = typeIds.length > 0 || kind !== "all" || Boolean(search);
  const resetPage = () => setPage(1);

  const addButton = (
    <button
      type="button"
      onClick={() => setEditing("new")}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 sm:h-10"
    >
      <Plus className="size-4" aria-hidden /> Add expense
    </button>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Expenses" description="Money spent from the shop. Each expense comes off the profit of its day." actions={addButton} />
      {notice && <Alert type="success">{notice}</Alert>}

      <div className="space-y-3">
        <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {(Object.keys(rangeLabels) as Range[]).map((value) => (
            <button key={value} type="button" aria-pressed={range === value} onClick={() => (setRange(value), resetPage())} className={chip(range === value)}>
              {rangeLabels[value]}
            </button>
          ))}
        </div>
        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <label className="flex items-center gap-2">
              From{" "}
              <input
                type="date"
                value={custom.from}
                max={custom.to || todayInShop()}
                onChange={(event) => (setCustom({ ...custom, from: event.target.value }), resetPage())}
                className={dateInput}
              />
            </label>
            <label className="flex items-center gap-2">
              to{" "}
              <input
                type="date"
                value={custom.to}
                min={custom.from}
                max={todayInShop()}
                onChange={(event) => (setCustom({ ...custom, to: event.target.value }), resetPage())}
                className={dateInput}
              />
            </label>
          </div>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales profit" value={profit ? formatPrice(profit.salesProfit) : "…"} hint={profit ? `${profit.sales} sale${profit.sales === 1 ? "" : "s"}${profit.profitWaiting ? ` · ${formatPrice(profit.profitWaiting)} waits for payment` : ""}` : undefined} />
        <Stat
          label="Expenses"
          value={profit ? formatPrice(profit.expenses) : "…"}
          hint={profit && profit.ownerExpenses > 0 ? `${formatPrice(profit.ownerExpenses)} owner's own` : undefined}
        />
        <Stat
          label="Net profit"
          value={profit ? formatPrice(profit.netProfit) : "…"}
          tone={profit ? (profit.netProfit < 0 ? "bad" : "good") : undefined}
          hint="Sales profit − expenses"
        />
        {profit?.tithe ? (
          <Stat
            label={`Tithe (${profit.tithe.rate}%)`}
            value={formatPrice(profit.tithe.due)}
            hint={`${formatPrice(profit.tithe.paid)} given · after it ${formatPrice(profit.netAfterTithe)}`}
          />
        ) : (
          <Stat label="Spent most on" value={result?.summary.byType[0]?.name ?? "—"} hint={result?.summary.byType[0] ? formatPrice(result.summary.byType[0].total) : undefined} />
        )}
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative block flex-1">
          <span className="sr-only">Search notes</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            type="search"
            value={searchText}
            onChange={(event) => (setSearchText(event.target.value), resetPage())}
            placeholder="Search notes"
            className="h-11 w-full rounded-lg border border-gray-300 bg-white pr-3 pl-9 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none sm:h-10"
          />
        </label>
        <Combobox
          multiple
          ariaLabel="Types"
          className="sm:w-56"
          value={typeIds}
          onChange={(value) => (setTypeIds(value), resetPage())}
          allLabel="Every type"
          clearable
          searchPlaceholder="Search types"
          options={(typesData?.data ?? []).map((type) => ({ value: type.id, label: type.name, description: type.isActive ? undefined : "Hidden" }))}
        />
        <Combobox
          ariaLabel="For"
          className="sm:w-52"
          value={kind}
          onChange={(value) => (setKind((value ?? "all") as typeof kind), resetPage())}
          searchable={false}
          options={[
            { value: "all", label: "Business and owner" },
            { value: "business", label: "Business only" },
            { value: "owner", label: "Owner's own only" },
          ]}
        />
      </div>

      <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isFetching && !isLoading && <Loader2 className="absolute top-3 right-3 size-4 animate-spin text-brand-500" aria-label="Updating" />}
        {isLoading && <Loader2 className="mx-auto my-16 size-6 animate-spin text-brand-600" aria-label="Loading" />}
        {error && <p className="px-4 py-10 text-center text-sm text-red-600">{getErrorMessage(error)}</p>}
        {result && result.items.length === 0 && (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <Wallet className="size-8 text-brand-300" aria-hidden />
            <p className="mt-3 text-sm font-medium text-gray-800">{filtersOn ? "No expenses match" : "No expenses on these days"}</p>
            {!filtersOn && <div className="mt-5">{addButton}</div>}
          </div>
        )}
        {result && result.items.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-2.5 text-sm text-gray-600">
              <span>
                {result.total} expense{result.total === 1 ? "" : "s"} · <strong className="font-semibold text-gray-900">{formatPrice(result.summary.total)}</strong>
              </span>
              <span className="flex flex-wrap gap-x-3 text-xs">
                {result.summary.byType.slice(0, 4).map((type) => (
                  <span key={type.typeId}>
                    {type.name} {formatPrice(type.total)}
                  </span>
                ))}
              </span>
            </div>
            <ul className="divide-y divide-gray-100">
              {result.items.map((expense) => (
                <li key={expense.id} className="flex items-center gap-2 pr-2">
                  <button type="button" onClick={() => setEditing(expense)} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-gray-900">{expense.type.name ?? "—"}</span>
                        {expense.kind === "owner" && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800">{expenseKindLabels.owner}</span>}
                        {expense.receipt && <ImageIcon className="size-3.5 text-gray-400" aria-label="Has a receipt photo" />}
                      </span>
                      <span className="block truncate text-sm text-gray-500">
                        {[formatDay(expense.spentOn), expense.method?.name, expense.note, expense.by].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-gray-900">{formatPrice(expense.amount)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(expense)}
                    aria-label="Delete"
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
          </>
        )}
      </section>

      {editing && (
        <ExpenseDialog
          expense={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null);
            setNotice(message);
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        tone="danger"
        title="Delete this expense?"
        description={
          deleting ? `${deleting.type.name} ${formatPrice(deleting.amount)} on ${formatDay(deleting.spentOn)}. The day's profit goes back up. It stays in the activity log.` : ""
        }
        confirmLabel="Delete"
        isLoading={removeState.isLoading}
        error={getErrorMessage(removeState.error) || undefined}
        onCancel={() => {
          removeState.reset();
          setDeleting(null);
        }}
        onConfirm={async () => {
          if (!deleting) return;
          const done = await remove(deleting.id);
          if (done.data) {
            setDeleting(null);
            setNotice("Expense deleted.");
          }
        }}
      />
    </div>
  );
}
