"use client";

import clsx from "clsx";
import { Wallet } from "lucide-react";
import { useState } from "react";
import { MethodSelect } from "@/components/company-lists/method-select";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { formatPrice } from "@/lib/labels";
import { usePaySelectedMutation } from "@/store/api/suppliers.api";
import { todayText } from "./pay-dialog";

const checkboxClasses = "size-5 shrink-0 cursor-pointer rounded border-gray-300 accent-brand-600";
const toCents = (value: number) => Math.round(value * 100);

type Payable = { id: string; left: number };

/** Chosen rows with money left, kept while going through the pages */
export function usePaySelection(rows: Payable[]) {
  const [chosen, setChosen] = useState<ReadonlyMap<string, number>>(new Map());
  const onPage = new Map(rows.map((row) => [row.id, row.left]));
  // Rows on this page count with their newest amount; one paid meanwhile is no longer chosen
  const selected = [...chosen].map(([id, left]) => ({ id, left: onPage.get(id) ?? left })).filter((row) => row.left > 0);
  const selectedIds = new Set(selected.map((row) => row.id));
  const payable = rows.filter((row) => row.left > 0);
  const allSelected = payable.length > 0 && payable.every((row) => selectedIds.has(row.id));

  const set = (changed: Payable[], isOn: boolean) => {
    const next = new Map(selected.map((row) => [row.id, row.left]));
    for (const row of changed) {
      if (isOn) next.set(row.id, row.left);
      else next.delete(row.id);
    }
    setChosen(next);
  };

  return {
    ids: [...selectedIds],
    total: selected.reduce((sum, row) => sum + toCents(row.left), 0) / 100,
    has: (id: string) => selectedIds.has(id),
    toggle: (row: Payable) => set([row], !selectedIds.has(row.id)),
    allSelected,
    hasPayable: payable.length > 0,
    toggleAll: () => set(payable, !allSelected),
    clear: () => setChosen(new Map()),
  };
}

type Selection = ReturnType<typeof usePaySelection>;

/** The checkbox of one row; an empty space when nothing is left to pay */
export function PayCheckbox({ selection, row, label }: { selection: Selection; row: Payable; label: string }) {
  if (row.left <= 0) return <span className="size-5 shrink-0" aria-hidden />;
  return <input type="checkbox" checked={selection.has(row.id)} onChange={() => selection.toggle(row)} aria-label={`Select ${label}`} className={checkboxClasses} />;
}

export type PaidFilter = "all" | "owe" | "paid";

/** Select all and, with a filter, which rows to show */
export function PayToolbar({ selection, filter }: { selection: Selection; filter?: { value: PaidFilter; labels: Record<PaidFilter, string>; onChange: (value: PaidFilter) => void } }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
      <label className={clsx("flex min-h-9 items-center gap-3 text-sm text-gray-700", !selection.hasPayable && "invisible")}>
        <input type="checkbox" checked={selection.allSelected} onChange={selection.toggleAll} disabled={!selection.hasPayable} className={checkboxClasses} />
        Select all on this page
      </label>
      {filter && (
        <div role="group" aria-label="Show" className="flex gap-1">
          {(Object.keys(filter.labels) as PaidFilter[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter.value === item}
              onClick={() => filter.onChange(item)}
              className={clsx("min-h-9 rounded-lg px-3 text-sm font-medium", filter.value === item ? "bg-brand-50 text-brand-700" : "text-gray-500 hover:bg-gray-50")}
            >
              {filter.labels[item]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const noun = { deliveries: ["delivery", "deliveries"], sold: ["sold item", "sold items"] } as const;

/** Stays in sight while rows are chosen: how many, what we owe for them, and the pay button */
export function PayBar({
  selection,
  supplierId,
  supplierName,
  payFor,
  onPaid,
}: {
  selection: Selection;
  supplierId: string;
  supplierName: string;
  payFor: "deliveries" | "sold";
  onPaid: (message: string) => void;
}) {
  const [isPaying, setIsPaying] = useState(false);
  const count = selection.ids.length;
  if (!count && !isPaying) return null;
  const what = `${count} ${noun[payFor][count === 1 ? 0 : 1]}`;

  return (
    <div role="region" aria-label="Selected" className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-brand-200 bg-brand-50 px-4 py-3 lg:bottom-0">
      <p className="text-sm text-gray-700" aria-live="polite">
        {what} selected · we owe <strong className="text-base font-semibold text-gray-900">{formatPrice(selection.total)}</strong>
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={selection.clear}>
          Clear
        </Button>
        <Button type="button" onClick={() => setIsPaying(true)}>
          <Wallet className="size-4" aria-hidden /> {payFor === "sold" ? "Mark as paid" : "Pay selected"}
        </Button>
      </div>
      {isPaying && (
        <PaySelectedDialog
          supplierId={supplierId}
          title={`Pay ${supplierName}`}
          what={what}
          payFor={payFor}
          deliveryIds={selection.ids}
          total={selection.total}
          onClose={(hasFailed) => {
            setIsPaying(false);
            // Amounts that changed elsewhere: choose again from the fresh list
            if (hasFailed) selection.clear();
          }}
          onPaid={() => {
            setIsPaying(false);
            selection.clear();
            onPaid(`${formatPrice(selection.total)} paid, for ${what}.`);
          }}
        />
      )}
    </div>
  );
}

/** The amount is fixed: everything owed for the chosen rows. Mount it only while it's open. */
function PaySelectedDialog({
  supplierId,
  title,
  what,
  payFor,
  deliveryIds,
  total,
  onClose,
  onPaid,
}: {
  supplierId: string;
  title: string;
  what: string;
  payFor: "deliveries" | "sold";
  deliveryIds: string[];
  total: number;
  onClose: (hasFailed: boolean) => void;
  onPaid: () => void;
}) {
  // What the user agreed to pay, even if the list behind refreshes
  const [agreed] = useState({ what, deliveryIds, total });
  const [pay, { isLoading, error }] = usePaySelectedMutation();
  const [paidOn, setPaidOn] = useState(todayText);
  const [methodId, setMethod] = useState("");
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");

  const submit = async () => {
    if (paidOn > todayText()) return setLocalError("The payment date is in the future.");
    setLocalError("");
    const result = await pay({
      id: supplierId,
      payFor,
      deliveryIds: agreed.deliveryIds,
      expectedTotal: agreed.total,
      paidOn: paidOn || null,
      methodId: methodId || undefined,
      note: note.trim() || null,
    });
    if (result.data) onPaid();
  };

  return (
    <FormDialog title={title} submitLabel={`Record ${formatPrice(agreed.total)}`} isLoading={isLoading} error={localError || getErrorMessage(error)} onSubmit={submit} onClose={() => onClose(Boolean(error))}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
        <span>{agreed.what}</span>
        <strong className="text-base font-semibold">{formatPrice(agreed.total)}</strong>
      </div>
      <p className="text-sm text-gray-600">
        {payFor === "sold" ? "Pays for the units already sold. Units still in stock stay owed." : "Pays everything left for the selected deliveries."}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Paid on" isRequired>
          <input type="date" value={paidOn} max={todayText()} onChange={(event) => setPaidOn(event.target.value)} className={inputClasses} />
        </Field>
        <MethodSelect isRequired={false} value={methodId} onChange={setMethod} />
        <Field label="Note (optional)">
          <input value={note} maxLength={300} onChange={(event) => setNote(event.target.value)} placeholder="Receipt 1043" className={inputClasses} />
        </Field>
      </div>
    </FormDialog>
  );
}
