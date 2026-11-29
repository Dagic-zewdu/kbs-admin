"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, Church, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { todayInShop } from "@/lib/labels";
import { decimalText } from "@/lib/numbers";
import {
  useCreateExpenseTypeMutation,
  useDeleteExpenseTypeMutation,
  useListExpenseTypesQuery,
  useReorderExpenseTypesMutation,
  useUpdateExpenseTypeMutation,
} from "@/store/api/expenses.api";
import { useUpdateSettingsMutation } from "@/store/api/settings.api";
import type { ExpenseType } from "@/types/expense";
import type { CompanySettings } from "@/types/settings";
import { Toggle } from "./company-lists-settings";

const section = "space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6";
const iconButton = "flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30";

const move = (list: ExpenseType[], index: number, by: -1 | 1) => {
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(index + by, 0, item);
  return next.map((entry) => entry.id);
};

// ---------- Tithe ----------

export function TitheSettings({ saved, canEdit }: { saved: CompanySettings; canEdit: boolean }) {
  const [enabled, setEnabled] = useState(saved.titheEnabled);
  const [rateText, setRateText] = useState(String(saved.titheRate));
  const [startDate, setStartDate] = useState(saved.titheStartDate ?? "");
  const [localError, setLocalError] = useState("");
  const [notice, setNotice] = useState("");
  const [update, { isLoading, error }] = useUpdateSettingsMutation();
  const rate = Number(rateText);
  const isChanged = enabled !== saved.titheEnabled || rate !== saved.titheRate || (startDate || null) !== saved.titheStartDate;

  const save = async () => {
    setNotice("");
    if (enabled && !(rate > 0 && rate <= 100)) return setLocalError("The rate is more than 0 and at most 100.");
    setLocalError("");
    // Switched on without a start date: from today
    const start = startDate || (enabled ? todayInShop() : null);
    const result = await update({ titheEnabled: enabled, titheRate: rate, titheStartDate: start });
    if (result.data) {
      setStartDate(start ?? "");
      setNotice("Saved.");
    }
  };

  return (
    <section id="tithe" className={section}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <Church className="size-4 text-gray-400" aria-hidden /> Give a tithe (Asrat)
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            A part of each day&apos;s sales profit, given to the church. A day with a loss has none. It&apos;s shown apart, not as an expense.
          </p>
        </div>
        <Toggle checked={enabled} onChange={(value) => (setEnabled(value), setNotice(""))} label="Give a tithe" disabled={!canEdit || isLoading} />
      </div>
      {enabled && (
        <fieldset disabled={!canEdit || isLoading} className="grid max-w-md gap-3 sm:grid-cols-2">
          <Field label="Rate, %" isRequired>
            <input
              inputMode="decimal"
              maxLength={6}
              value={rateText}
              onChange={(event) => (setRateText(decimalText(event.target.value)), setNotice(""))}
              className={inputClasses}
            />
          </Field>
          <Field label="Count from">
            <input type="date" value={startDate} max={todayInShop()} onChange={(event) => (setStartDate(event.target.value), setNotice(""))} className={inputClasses} />
          </Field>
        </fieldset>
      )}
      {enabled && <p className="text-xs text-gray-500">Days before the start date owe no tithe. Left empty, it counts from today.</p>}
      {!canEdit && <p className="text-xs text-gray-500">Only a super admin can change this.</p>}
      {(localError || error) && <Alert>{localError || getErrorMessage(error)}</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}
      {canEdit && (
        <Button type="button" onClick={save} isLoading={isLoading} disabled={!isChanged}>
          Save
        </Button>
      )}
    </section>
  );
}

// ---------- Expense types ----------

function TypeDialog({ type, onClose }: { type: ExpenseType | null; onClose: (message?: string) => void }) {
  const [name, setName] = useState(type?.name ?? "");
  const [create, createState] = useCreateExpenseTypeMutation();
  const [update, updateState] = useUpdateExpenseTypeMutation();
  const submit = async () => {
    const value = name.trim();
    const result = type ? await update({ id: type.id, name: value }) : await create(value);
    if (result.data) onClose(type ? `${value} saved.` : `${value} added.`);
  };
  return (
    <FormDialog
      title={type ? `Rename ${type.name}` : "Add an expense type"}
      submitLabel={type ? "Save" : "Add"}
      isLoading={createState.isLoading || updateState.isLoading}
      error={getErrorMessage(createState.error || updateState.error)}
      onSubmit={submit}
      onClose={() => onClose()}
    >
      <Field label="Name" isRequired>
        <input value={name} maxLength={60} autoFocus onChange={(event) => setName(event.target.value)} placeholder="Rent" className={inputClasses} />
      </Field>
    </FormDialog>
  );
}

export function ExpenseTypesSettings({ canEdit }: { canEdit: boolean }) {
  const { data, isLoading } = useListExpenseTypesQuery({ all: true });
  const [update] = useUpdateExpenseTypeMutation();
  const [reorder] = useReorderExpenseTypesMutation();
  const [remove, removeState] = useDeleteExpenseTypeMutation();
  const [editing, setEditing] = useState<ExpenseType | null | "new">(null);
  const [deleting, setDeleting] = useState<ExpenseType | null>(null);
  const [notice, setNotice] = useState("");
  const types = data?.data ?? [];

  return (
    <section className={section}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Expense types</h2>
          <p className="mt-1 text-sm text-gray-500">Shown when you add an expense, in this order. Staff can add one from the list too; hidden ones stay on old expenses.</p>
        </div>
        {canEdit && (
          <button type="button" onClick={() => setEditing("new")} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
            <Plus className="size-4" aria-hidden /> Add type
          </button>
        )}
      </div>
      {notice && <Alert type="success">{notice}</Alert>}
      {isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
          {types.map((type, index) => (
            <li key={type.id} className={clsx("flex items-center gap-2 px-3 py-2 text-sm", !type.isActive && "opacity-60")}>
              <span className="min-w-0 flex-1">
                <span className="font-medium text-gray-900">{type.name}</span>
                {!type.isActive && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Hidden</span>}
              </span>
              {canEdit && (
                <>
                  <button type="button" className={iconButton} disabled={index === 0} onClick={() => reorder(move(types, index, -1))} aria-label={`Move ${type.name} up`}>
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={index === types.length - 1}
                    onClick={() => reorder(move(types, index, 1))}
                    aria-label={`Move ${type.name} down`}
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={() => update({ id: type.id, isActive: !type.isActive })}
                    aria-label={type.isActive ? `Hide ${type.name}` : `Show ${type.name}`}
                  >
                    {type.isActive ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
                  </button>
                  <button type="button" className={iconButton} onClick={() => setEditing(type)} aria-label={`Rename ${type.name}`}>
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button type="button" className={clsx(iconButton, "hover:text-red-700")} onClick={() => setDeleting(type)} aria-label={`Delete ${type.name}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <TypeDialog
          type={editing === "new" ? null : editing}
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
        description="Only a type no expense used can be deleted. Otherwise hide it."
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
            setNotice("Type deleted.");
          }
        }}
      />
    </section>
  );
}
