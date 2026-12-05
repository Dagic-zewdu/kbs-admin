"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, DollarSign, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { decimalText } from "@/lib/numbers";
import {
  useCreateExchangeRateMutation,
  useDeleteExchangeRateMutation,
  useListExchangeRatesQuery,
  useReorderExchangeRatesMutation,
  useUpdateExchangeRateMutation,
} from "@/store/api/orders.api";
import type { ExchangeRate } from "@/types/order";

const section = "space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6";
const iconButton = "flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30";

/** 176 → "176", 176.5 → "176.50" */
export const formatRate = (rate: number) => rate.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(rate) ? 0 : 2, maximumFractionDigits: 4 });

const move = (list: ExchangeRate[], index: number, by: -1 | 1) => {
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(index + by, 0, item);
  return next.map((entry) => entry.id);
};

function RateDialog({ rate, onClose }: { rate: ExchangeRate | null; onClose: (message?: string) => void }) {
  const [name, setName] = useState(rate?.name ?? "");
  const [value, setValue] = useState(rate ? String(rate.rate) : "");
  const [localError, setLocalError] = useState("");
  const [create, createState] = useCreateExchangeRateMutation();
  const [update, updateState] = useUpdateExchangeRateMutation();
  const submit = async () => {
    const number = Number(value);
    if (name.trim().length < 2) return setLocalError("Enter the name.");
    if (!(number > 0)) return setLocalError("Enter how many ETB 1 USD is.");
    setLocalError("");
    const body = { name: name.trim(), rate: number };
    const result = rate ? await update({ id: rate.id, ...body }) : await create(body);
    if (result.data) onClose(rate ? `${body.name} saved.` : `${body.name} added.`);
  };
  return (
    <FormDialog
      title={rate ? `Edit ${rate.name}` : "Add an exchange rate"}
      submitLabel={rate ? "Save" : "Add"}
      isLoading={createState.isLoading || updateState.isLoading}
      error={localError || getErrorMessage(createState.error || updateState.error)}
      onSubmit={submit}
      onClose={() => onClose()}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" isRequired>
          <input value={name} maxLength={60} autoFocus onChange={(event) => setName(event.target.value)} placeholder="Bank rate" className={inputClasses} />
        </Field>
        <Field label="1 USD in ETB" isRequired>
          <input inputMode="decimal" value={value} onChange={(event) => setValue(decimalText(event.target.value))} placeholder="176" className={inputClasses} />
        </Field>
      </div>
      {rate && <p className="text-xs text-gray-500">Orders already priced keep the rate they used.</p>}
    </FormDialog>
  );
}

/** Exchange rates for supplier orders priced in USD (Crypto rate, Bank rate …) */
export function ExchangeRateSettings({ canEdit }: { canEdit: boolean }) {
  const { data, isLoading } = useListExchangeRatesQuery();
  const [reorder] = useReorderExchangeRatesMutation();
  const [update] = useUpdateExchangeRateMutation();
  const [remove, removeState] = useDeleteExchangeRateMutation();
  const [editing, setEditing] = useState<ExchangeRate | null | "new">(null);
  const [deleting, setDeleting] = useState<ExchangeRate | null>(null);
  const [notice, setNotice] = useState("");
  const rates = data?.data ?? [];

  return (
    <section id="exchange-rates" className={section}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <DollarSign className="size-4 text-gray-400" aria-hidden /> Exchange rates (1 USD in ETB)
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Picked when a supplier order is priced in USD; the default (★) is chosen first. You can also type any rate on the order.
          </p>
        </div>
        {canEdit && (
          <button type="button" onClick={() => setEditing("new")} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
            <Plus className="size-4" aria-hidden /> Add rate
          </button>
        )}
      </div>
      {notice && <Alert type="success">{notice}</Alert>}
      {isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : rates.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-200 px-3 py-4 text-center text-sm text-gray-500">No rates. Orders in USD need a rate typed on the order.</p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
          {rates.map((rate, index) => (
            <li key={rate.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-medium text-gray-900">{rate.name}</span>
                {rate.isDefault && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Default</span>}
              </span>
              <span className="text-gray-700 tabular-nums">
                1 USD = <strong className="font-semibold text-gray-900">{formatRate(rate.rate)}</strong> ETB
              </span>
              {canEdit && (
                <>
                  <button type="button" className={iconButton} disabled={index === 0} onClick={() => reorder(move(rates, index, -1))} aria-label={`Move ${rate.name} up`}>
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button type="button" className={iconButton} disabled={index === rates.length - 1} onClick={() => reorder(move(rates, index, 1))} aria-label={`Move ${rate.name} down`}>
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={clsx(iconButton, rate.isDefault && "text-brand-600")}
                    disabled={rate.isDefault}
                    onClick={async () => {
                      const result = await update({ id: rate.id, isDefault: true });
                      if (result.data) setNotice(`${rate.name} is now the default.`);
                    }}
                    aria-label={rate.isDefault ? `${rate.name} is the default` : `Make ${rate.name} the default`}
                    title={rate.isDefault ? "The default" : "Make it the default"}
                  >
                    <Star className={clsx("size-4", rate.isDefault && "fill-current")} aria-hidden />
                  </button>
                  <button type="button" className={iconButton} onClick={() => setEditing(rate)} aria-label={`Edit ${rate.name}`}>
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button type="button" className={clsx(iconButton, "hover:text-red-700")} onClick={() => setDeleting(rate)} aria-label={`Delete ${rate.name}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {!canEdit && <p className="text-xs text-gray-500">Only a super admin can change these.</p>}
      {editing && (
        <RateDialog
          rate={editing === "new" ? null : editing}
          onClose={(message) => {
            setEditing(null);
            if (message) setNotice(message);
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        tone="danger"
        title={`Delete ${deleting?.name}?`}
        description="Orders already priced with it keep their rate."
        confirmLabel="Delete"
        isLoading={removeState.isLoading}
        error={getErrorMessage(removeState.error) || undefined}
        onCancel={() => {
          removeState.reset();
          setDeleting(null);
        }}
        onConfirm={async () => {
          if (!deleting) return;
          const result = await remove(deleting.id);
          if (result.data) {
            setDeleting(null);
            setNotice("Rate deleted.");
          }
        }}
      />
    </section>
  );
}
