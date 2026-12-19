"use client";

import clsx from "clsx";
import { ArrowDownLeft, ArrowUpRight, Loader2, Pencil, Phone, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay, formatPrice } from "@/lib/labels";
import { useDeleteLenderMutation, useGetLenderQuery, useRemoveLoanEntryMutation } from "@/store/api/loans.api";
import type { LoanEntry, LoanEntryKind } from "@/types/loan";
import { EditLenderDialog, LoanEntryDialog } from "./loan-dialogs";

/** One lender: what we owe, and every amount borrowed and paid back */
export function LenderView({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { data, isLoading, error } = useGetLenderQuery(id);
  const [entryKind, setEntryKind] = useState<LoanEntryKind | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [removing, setRemoving] = useState<LoanEntry | null>(null);
  const [notice, setNotice] = useState(params.get("new") ? "The lender was added." : "");
  const [remove, removeState] = useRemoveLoanEntryMutation();
  const [deleteLender, deleteState] = useDeleteLenderMutation();
  const lender = data?.data;

  if (isLoading) return <Loader2 className="mx-auto mt-16 size-6 animate-spin text-brand-600" aria-label="Loading" />;
  if (error || !lender) return <Alert>{getErrorMessage(error) || "Lender not found"}</Alert>;

  const actions = (
    <>
      {lender.owed > 0 && <Button onClick={() => setEntryKind("repaid")}>Pay back</Button>}
      <Button variant="secondary" onClick={() => setEntryKind("borrowed")}>
        Borrow more
      </Button>
      <Button variant="ghost" onClick={() => setIsEditing(true)}>
        <Pencil className="size-4" aria-hidden /> Edit
      </Button>
    </>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={lender.name} description={lender.note ?? undefined} backHref="/loans" actions={actions} />
      {lender.phone && (
        <a href={`tel:${lender.phone}`} className="-mt-2 inline-flex items-center gap-1.5 text-sm text-brand-700 hover:underline">
          <Phone className="size-4" aria-hidden /> {lender.phone}
        </a>
      )}
      {notice && <Alert type="success">{notice}</Alert>}

      <dl className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">Borrowed</dt>
          <dd className="mt-1 text-lg font-semibold text-gray-900">{formatPrice(lender.borrowed)}</dd>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">Paid back</dt>
          <dd className="mt-1 text-lg font-semibold text-gray-900">{formatPrice(lender.repaid)}</dd>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">We owe</dt>
          <dd className={clsx("mt-1 text-lg font-semibold", lender.owed > 0 ? "text-amber-800" : "text-emerald-700")}>{lender.owed > 0 ? formatPrice(lender.owed) : "Paid back"}</dd>
        </div>
      </dl>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">History</h2>
        <ul className="divide-y divide-gray-100">
          {lender.entries.map((entry) => {
            const isRepay = entry.kind === "repaid";
            return (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className={clsx("flex size-8 shrink-0 items-center justify-center rounded-full", isRepay ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>
                  {isRepay ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownLeft className="size-4" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-gray-900">
                    {isRepay ? "Paid back" : "Borrowed"} {formatPrice(entry.amount)}
                  </span>
                  <span className="block truncate text-gray-500">{[formatDay(entry.onDate), entry.method?.name, entry.note, entry.by && `by ${entry.by}`].filter(Boolean).join(" · ")}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setRemoving(entry)}
                  aria-label={`Remove ${isRepay ? "payment" : "loan"} of ${formatPrice(entry.amount)}`}
                  title="Remove (entered by mistake)"
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div>
        <button type="button" onClick={() => setIsDeleting(true)} className="text-sm font-medium text-red-700 hover:underline">
          Delete this lender
        </button>
      </div>

      {entryKind && (
        <LoanEntryDialog lender={lender} kind={entryKind} onClose={() => setEntryKind(null)} onDone={(message) => (setEntryKind(null), setNotice(message))} />
      )}
      {isEditing && <EditLenderDialog lender={lender} onClose={() => setIsEditing(false)} onDone={() => (setIsEditing(false), setNotice("Saved."))} />}
      <ConfirmDialog
        open={Boolean(removing)}
        tone="danger"
        title={removing?.kind === "repaid" ? "Remove this payment?" : "Remove this loan?"}
        description={removing ? `${formatPrice(removing.amount)} on ${formatDay(removing.onDate)}. Only when it was entered by mistake. What we owe changes.` : ""}
        confirmLabel="Remove"
        isLoading={removeState.isLoading}
        error={getErrorMessage(removeState.error)}
        onCancel={() => (setRemoving(null), removeState.reset())}
        onConfirm={async () => {
          const result = await remove(removing!.id);
          if (result.data) {
            setRemoving(null);
            setNotice("Removed.");
          }
        }}
      />
      <ConfirmDialog
        open={isDeleting}
        tone="danger"
        title={`Delete ${lender.name}?`}
        description={`The lender and all their history are removed.${lender.owed > 0 ? ` We still owe them ${formatPrice(lender.owed)}.` : ""} This can't be undone.`}
        confirmLabel="Delete"
        isLoading={deleteState.isLoading}
        error={getErrorMessage(deleteState.error)}
        onCancel={() => setIsDeleting(false)}
        onConfirm={async () => {
          const result = await deleteLender(lender.id);
          if (result.data) router.push(`/loans?deleted=${encodeURIComponent(lender.name)}`);
        }}
      />
    </div>
  );
}
