"use client";

import clsx from "clsx";
import { Church, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { MethodSelect, useMethods } from "@/components/company-lists/method-select";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { useKeepPageInRange, usePageParams } from "@/hooks/use-page-params";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay, formatPrice, todayInShop } from "@/lib/labels";
import { decimalText } from "@/lib/numbers";
import { useListTitheQuery, useListTithePaymentsQuery, usePayTitheMutation, useRemoveTithePaymentMutation } from "@/store/api/expenses.api";
import type { TitheDay, TithePage, TithePayment, TitheStatus } from "@/types/tithe";

type StatusFilter = "all" | "open" | "paid";
const cents = (value: number) => Math.round(value * 100);

const statusStyles: Record<TitheStatus, [string, string]> = {
  paid: ["Paid", "bg-emerald-50 text-emerald-800"],
  partial: ["Partly paid", "bg-amber-50 text-amber-800"],
  unpaid: ["Not paid", "bg-red-50 text-red-700"],
  none: ["No tithe (loss)", "bg-gray-100 text-gray-600"],
};

const chip = (isOn: boolean) =>
  clsx(
    "min-h-9 shrink-0 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
    isOn ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
  );

/** Pay several days at once: every open day up to the chosen one, or another amount (oldest days first) */
function PayDialog({ upTo, left, onClose, onDone }: { upTo: TitheDay | null; left: number; onClose: () => void; onDone: (message: string) => void }) {
  const [mode, setMode] = useState<"days" | "amount">(upTo || left > 0 ? "days" : "amount");
  const [amount, setAmount] = useState("");
  const { cash } = useMethods();
  const [chosenMethod, setMethod] = useState("");
  const method = chosenMethod || cash?.id || "";
  const [paidOn, setPaidOn] = useState(todayInShop());
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [pay, { isLoading, error }] = usePayTitheMutation();

  const submit = async () => {
    const value = Number(amount);
    if (mode === "amount" && !(value > 0)) return setLocalError("Enter the amount.");
    const result = await pay({
      ...(mode === "days" ? (upTo ? { upTo: upTo.day } : { upTo: todayInShop() }) : { amount: value }),
      paidOn,
      methodId: method || undefined,
      note: note.trim() || null,
    });
    if (result.data) onDone(mode === "days" ? "Tithe paid. Those days are marked paid." : `${formatPrice(value)} given.`);
  };

  return (
    <FormDialog title="Pay the tithe" submitLabel="Mark as paid" isLoading={isLoading} error={localError || getErrorMessage(error)} onSubmit={submit} onClose={onClose}>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={mode === "days"} onClick={() => setMode("days")} className={chip(mode === "days")}>
          {upTo ? `Every open day up to ${formatDay(upTo.day)}` : "Every open day"}
        </button>
        <button type="button" aria-pressed={mode === "amount"} onClick={() => setMode("amount")} className={chip(mode === "amount")}>
          Another amount
        </button>
      </div>
      {mode === "days" ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          {upTo ? "The open days up to this one are paid together (oldest first)." : `All that is left: ${formatPrice(left)}.`} The amount is worked out for you.
        </p>
      ) : (
        <Field label="Amount, ETB" isRequired>
          <input inputMode="decimal" autoFocus value={amount} onChange={(event) => (setAmount(decimalText(event.target.value)), setLocalError(""))} className={inputClasses} />
        </Field>
      )}
      {mode === "amount" && <p className="text-xs text-gray-500">It covers the oldest open days first. More than is due counts for the next days.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <MethodSelect value={method} onChange={setMethod} label="Given by" />
        <Field label="Given on" isRequired>
          <input type="date" value={paidOn} max={todayInShop()} onChange={(event) => setPaidOn(event.target.value)} className={inputClasses} />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input value={note} maxLength={300} placeholder="Given to St. Mary church" onChange={(event) => setNote(event.target.value)} className={inputClasses} />
      </Field>
    </FormDialog>
  );
}

function Payments({ onRemoved }: { onRemoved: (message: string) => void }) {
  const { page, limit, setPage, setLimit } = usePageParams({ prefix: "payments", defaultLimit: 10 });
  const { data, isLoading } = useListTithePaymentsQuery({ page, limit });
  useKeepPageInRange(page, data?.data, setPage);
  const [removing, setRemoving] = useState<TithePayment | null>(null);
  const [remove, removeState] = useRemoveTithePaymentMutation();
  const result = data?.data;
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <h2 className="border-b border-gray-100 px-4 py-3 text-base font-semibold text-gray-900">Given</h2>
      {isLoading && <Loader2 className="mx-auto my-8 size-5 animate-spin text-brand-600" aria-label="Loading" />}
      {result && result.items.length === 0 && <p className="px-4 py-8 text-center text-sm text-gray-500">Nothing given yet.</p>}
      {result && result.items.length > 0 && (
        <>
          <ul className="divide-y divide-gray-100">
            {result.items.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">
                    {formatPrice(payment.amount)} <span className="font-normal text-gray-500">· {payment.method?.name}</span>
                  </p>
                  <p className="text-xs break-words text-gray-500">
                    {formatDay(payment.paidOn)}
                    {payment.forFrom && ` · for ${formatDay(payment.forFrom)}${payment.forTo && payment.forTo !== payment.forFrom ? ` – ${formatDay(payment.forTo)}` : ""}`}
                    {[payment.by, payment.note].filter(Boolean).map((text) => ` · ${text}`)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRemoving(payment)}
                  aria-label="Remove"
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
      <ConfirmDialog
        open={Boolean(removing)}
        tone="danger"
        title="Remove this payment?"
        description={
          removing
            ? `${formatPrice(removing.amount)} on ${formatDay(removing.paidOn)}. Only for one entered by mistake: its days become open again. It stays in the activity log.`
            : ""
        }
        confirmLabel="Remove"
        isLoading={removeState.isLoading}
        error={getErrorMessage(removeState.error) || undefined}
        onCancel={() => {
          removeState.reset();
          setRemoving(null);
        }}
        onConfirm={async () => {
          if (!removing) return;
          const done = await remove(removing.id);
          if (done.data) {
            setRemoving(null);
            onRemoved("Payment removed.");
          }
        }}
      />
    </section>
  );
}

function Summary({ data }: { data: TithePage }) {
  const { summary } = data;
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <dt className="text-xs text-gray-500">Tithe so far</dt>
        <dd className="mt-1 text-lg font-semibold text-gray-900">{formatPrice(summary.due)}</dd>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <dt className="text-xs text-gray-500">Given</dt>
        <dd className="mt-1 text-lg font-semibold text-emerald-700">{formatPrice(summary.paid)}</dd>
      </div>
      <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-4 sm:col-span-1">
        <dt className="text-xs text-gray-500">{summary.paidAhead > 0 ? "Given ahead" : "Left to give"}</dt>
        <dd className={clsx("mt-1 text-lg font-semibold", summary.left > 0 ? "text-amber-800" : "text-gray-900")}>
          {formatPrice(summary.paidAhead > 0 ? summary.paidAhead : summary.left)}
        </dd>
        {summary.paidAhead > 0 && <p className="mt-0.5 text-xs text-gray-500">Counts for the next days</p>}
      </div>
    </dl>
  );
}

/** Tithe (Asrat): a part of each day's sales profit given to the church */
export function TitheView() {
  const [status, setStatus] = useState<StatusFilter>("all");
  const { page, limit, setPage, setLimit } = usePageParams({ defaultLimit: 20 });
  const { data, isLoading, isFetching, error } = useListTitheQuery({ page, limit, status }, { refetchOnMountOrArgChange: true });
  useKeepPageInRange(page, data?.data, setPage);
  const [paying, setPaying] = useState<{ upTo: TitheDay | null } | null>(null);
  const [notice, setNotice] = useState("");
  const result = data?.data;

  if (isLoading) return <Loader2 className="mx-auto mt-16 size-6 animate-spin text-brand-600" aria-label="Loading" />;
  if (!result) return <p className="py-16 text-center text-sm text-red-600">{getErrorMessage(error)}</p>;

  const description = `${result.settings.rate}% of the profit of each day's paid sales, given to the church. An unpaid sale counts once it is paid. A day with a loss has none. It isn't an expense.`;
  if (!result.settings.enabled)
    return (
      <div className="space-y-5">
        <PageHeader title="Tithe (Asrat)" description="A part of each day's sales profit, given to the church." />
        <div className="flex flex-col items-center rounded-xl border border-gray-200 bg-white px-4 py-14 text-center">
          <Church className="size-8 text-brand-300" aria-hidden />
          <p className="mt-3 text-sm font-medium text-gray-800">Your company doesn&apos;t give a tithe</p>
          <p className="mt-1 text-sm text-gray-500">A super admin can switch it on in Settings.</p>
          <Link href="/settings#tithe" className="mt-4 text-sm font-medium text-brand-700 hover:underline">
            Open Settings
          </Link>
        </div>
      </div>
    );

  const payButton = (
    <button
      type="button"
      onClick={() => setPaying({ upTo: null })}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 sm:h-10"
    >
      <Church className="size-4" aria-hidden /> Pay the tithe
    </button>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Tithe (Asrat)" description={description} actions={payButton} />
      {notice && <Alert type="success">{notice}</Alert>}
      <Summary data={result} />
      {result.settings.startDate && <p className="text-xs text-gray-500">Counted from {formatDay(result.settings.startDate)}.</p>}

      <div className="flex gap-1.5">
        {(
          [
            ["all", "All days"],
            ["open", "Not paid"],
            ["paid", "Paid"],
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={status === value} onClick={() => (setStatus(value), setPage(1))} className={chip(status === value)}>
            {label}
          </button>
        ))}
      </div>

      <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isFetching && <Loader2 className="absolute top-3 right-3 size-4 animate-spin text-brand-500" aria-label="Updating" />}
        {result.items.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-gray-500">{status === "all" ? "No sales since the start date yet." : "No days here."}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-gray-50 text-left text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Day</th>
                    <th className="px-4 py-2.5 text-right font-medium">Sales</th>
                    <th className="px-4 py-2.5 text-right font-medium">Profit</th>
                    <th className="px-4 py-2.5 text-right font-medium">Tithe</th>
                    <th className="px-4 py-2.5 text-right font-medium">Given</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.items.map((day) => {
                    const [statusLabel, style] = statusStyles[day.status];
                    // No tithe because of a loss, or because nothing paid was sold that day
                    const label = day.status === "none" && day.profit >= 0 ? "No tithe" : statusLabel;
                    return (
                      <tr key={day.day}>
                        <td className="px-4 py-3 font-medium text-gray-900">{formatDay(day.day)}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{day.sales}</td>
                        <td className={clsx("px-4 py-3 text-right", day.profit < 0 ? "text-red-700" : "text-gray-900")}>{formatPrice(day.profit)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatPrice(day.due)}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{formatPrice(day.paid)}</td>
                        <td className="px-4 py-3">
                          <span className={clsx("rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", style)}>{label}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {cents(day.left) > 0 && (
                            <button type="button" onClick={() => setPaying({ upTo: day })} className="text-sm font-medium whitespace-nowrap text-brand-700 hover:underline">
                              Pay up to here
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={result.page} totalPages={result.totalPages} total={result.total} limit={result.limit} onPageChange={setPage} onLimitChange={setLimit} />
          </>
        )}
      </section>

      <Payments onRemoved={setNotice} />

      {paying && (
        <PayDialog
          upTo={paying.upTo}
          left={result.summary.left}
          onClose={() => setPaying(null)}
          onDone={(message) => {
            setPaying(null);
            setNotice(message);
          }}
        />
      )}
    </div>
  );
}
