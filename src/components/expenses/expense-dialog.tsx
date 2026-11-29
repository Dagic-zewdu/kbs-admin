"use client";

import clsx from "clsx";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { MethodSelect, useMethods } from "@/components/company-lists/method-select";
import { getErrorMessage } from "@/lib/api-error";
import { todayInShop } from "@/lib/labels";
import { decimalText } from "@/lib/numbers";
import {
  useCreateExpenseMutation,
  useCreateExpenseTypeMutation,
  useListExpenseTypesQuery,
  useUpdateExpenseMutation,
  useUploadExpenseReceiptMutation,
} from "@/store/api/expenses.api";
import { expenseKindLabels, type Expense, type ExpenseKind } from "@/types/expense";

const NEW_TYPE = "__new__";
const MAX_PHOTO = 5 * 1024 * 1024;

/** Record or change an expense: date, type (or a new one), amount, business or owner's own, paid by, note and receipt photo */
export function ExpenseDialog({ expense, onClose, onDone }: { expense: Expense | null; onClose: () => void; onDone: (message: string) => void }) {
  const { data: typesData } = useListExpenseTypesQuery();
  const types = typesData?.data ?? [];
  const { cash } = useMethods();
  const [spentOn, setSpentOn] = useState(expense?.spentOn ?? todayInShop());
  const [chosenType, setTypeId] = useState(expense?.type.id ?? "");
  const typeId = chosenType || types[0]?.id || "";
  const [newType, setNewType] = useState("");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [kind, setKind] = useState<ExpenseKind>(expense?.kind ?? "business");
  const [chosenMethod, setMethod] = useState(expense?.method?.id ?? "");
  const method = chosenMethod || cash?.id || "";
  const [note, setNote] = useState(expense?.note ?? "");
  const [receipt, setReceipt] = useState<{ id: string; url: string } | null>(expense?.receipt ?? null);
  const [localError, setLocalError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [createType, createTypeState] = useCreateExpenseTypeMutation();
  const [upload, uploadState] = useUploadExpenseReceiptMutation();
  const [create, createState] = useCreateExpenseMutation();
  const [update, updateState] = useUpdateExpenseMutation();
  const isAddingType = chosenType === NEW_TYPE;

  const addType = async () => {
    const name = newType.trim();
    if (!name) return setLocalError("Enter the new type's name.");
    const result = await createType(name);
    if (result.data) {
      setTypeId(result.data.data.id);
      setNewType("");
      setLocalError("");
    } else {
      // Already a type: choose it
      const existing = (result.error as { data?: { error?: { id?: string } } } | undefined)?.data?.error?.id;
      if (existing && types.some((type) => type.id === existing)) {
        setTypeId(existing);
        setNewType("");
      }
    }
  };

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return setLocalError("The receipt photo is a PNG, JPEG or WebP image.");
    if (file.size > MAX_PHOTO) return setLocalError("The receipt photo is at most 5 MB.");
    setLocalError("");
    const result = await upload(file);
    if (result.data) setReceipt({ id: result.data.data.id, url: result.data.data.url });
  };

  const submit = async () => {
    const value = Number(amount);
    if (isAddingType) return setLocalError("Add the new type first, or choose one.");
    if (!typeId) return setLocalError("Choose the type.");
    if (!(value > 0)) return setLocalError("Enter the amount.");
    if (spentOn > todayInShop()) return setLocalError("The date is in the future.");
    const body = { spentOn, typeId, kind, amount: value, methodId: method || undefined, note: note.trim() || null, receiptFileId: receipt?.id ?? null };
    const result = expense ? await update({ id: expense.id, ...body }) : await create(body);
    if (result.data) onDone(expense ? "Expense saved." : "Expense recorded.");
  };

  return (
    <FormDialog
      title={expense ? "Edit expense" : "Add an expense"}
      submitLabel={expense ? "Save" : "Add expense"}
      isLoading={createState.isLoading || updateState.isLoading}
      error={localError || getErrorMessage(createState.error || updateState.error || createTypeState.error || uploadState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Type" isRequired>
          <select value={chosenType === NEW_TYPE ? NEW_TYPE : typeId} onChange={(event) => (setTypeId(event.target.value), setLocalError(""))} className={inputClasses}>
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
            {expense && !types.some((type) => type.id === expense.type.id) && <option value={expense.type.id}>{expense.type.name ?? "Hidden type"}</option>}
            <option value={NEW_TYPE}>+ Add a new type…</option>
          </select>
        </Field>
        <Field label="Amount, ETB" isRequired>
          <input
            inputMode="decimal"
            autoFocus={!expense}
            value={amount}
            onChange={(event) => (setAmount(decimalText(event.target.value)), setLocalError(""))}
            className={inputClasses}
          />
        </Field>
      </div>
      {chosenType === NEW_TYPE && (
        <div className="flex items-end gap-2 rounded-lg bg-brand-50 p-3">
          <div className="flex-1">
            <Field label="New type">
              <input
                value={newType}
                maxLength={60}
                autoFocus
                placeholder="Rent"
                onChange={(event) => setNewType(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addType();
                  }
                }}
                className={inputClasses}
              />
            </Field>
          </div>
          <button
            type="button"
            onClick={addType}
            disabled={createTypeState.isLoading}
            className="inline-flex h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60 sm:h-10"
          >
            {createTypeState.isLoading ? <Loader2 className="size-4 animate-spin" aria-label="Adding" /> : "Add"}
          </button>
        </div>
      )}
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-gray-700">For</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(expenseKindLabels) as ExpenseKind[]).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
              className={clsx(
                "min-h-9 rounded-full border px-3 text-sm font-medium",
                kind === value ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-300",
              )}
            >
              {value === "business" ? "The business" : "Owner's own"}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <MethodSelect value={method} onChange={setMethod} label="Paid by" />
        <Field label="Date" isRequired>
          <input type="date" value={spentOn} max={todayInShop()} onChange={(event) => setSpentOn(event.target.value)} className={inputClasses} />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="Taxi to Merkato for stock" className={inputClasses} />
      </Field>
      <div>
        <span className="mb-1.5 block text-sm font-medium text-gray-700">Receipt photo (optional)</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(event) => pickPhoto(event.target.files?.[0])}
        />
        {receipt ? (
          <div className="relative inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={receipt.url} alt="Receipt" className="h-28 rounded-lg border border-gray-200 object-cover" />
            <button
              type="button"
              onClick={() => setReceipt(null)}
              aria-label="Remove the photo"
              className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full bg-white text-gray-600 shadow ring-1 ring-gray-200 hover:text-red-700"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadState.isLoading}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 text-sm text-gray-700 hover:border-brand-400"
          >
            {uploadState.isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />} Add a photo
          </button>
        )}
      </div>
    </FormDialog>
  );
}
