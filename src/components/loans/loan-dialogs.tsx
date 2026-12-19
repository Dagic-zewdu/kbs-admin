"use client";

import { useState } from "react";
import { MethodSelect, useMethods } from "@/components/company-lists/method-select";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { formatPrice, todayInShop } from "@/lib/labels";
import { decimalText } from "@/lib/numbers";
import { useAddLoanEntryMutation, useCreateLenderMutation, useUpdateLenderMutation } from "@/store/api/loans.api";
import type { Lender, LenderDetail, LoanEntryKind } from "@/types/loan";

const isPhone = (text: string) => /^\+?\d{7,15}$/.test(text.replace(/[\s\-().]/g, ""));

/** A new lender with what we borrowed */
export function AddLenderDialog({ onClose, onDone }: { onClose: () => void; onDone: (lender: LenderDetail) => void }) {
  const { cash } = useMethods();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [borrowedOn, setBorrowedOn] = useState(todayInShop());
  const [chosenMethod, setMethod] = useState("");
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [create, { isLoading, error }] = useCreateLenderMutation();
  const typing = (apply: () => void) => (apply(), setLocalError(""));

  const submit = async () => {
    const value = Number(amount);
    if (name.trim().length < 2) return setLocalError("Enter the lender's name.");
    if (phone.trim() && !isPhone(phone)) return setLocalError("Enter the phone like 0911 234 567, or leave it empty.");
    if (!(value > 0)) return setLocalError("Enter how much we borrowed.");
    if (!borrowedOn || borrowedOn > todayInShop()) return setLocalError("Enter the day we borrowed it, not in the future.");
    const result = await create({ name: name.trim(), phone: phone.trim() || null, note: note.trim() || null, amount: value, borrowedOn, methodId: chosenMethod || cash?.id || undefined });
    if (result.data) onDone(result.data.data);
  };

  return (
    <FormDialog title="Add a lender" submitLabel="Add lender" isLoading={isLoading} error={localError || getErrorMessage(error)} onSubmit={submit} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Lender's name" isRequired>
          <input value={name} onChange={(event) => typing(() => setName(event.target.value))} placeholder="Abebe Kebede" maxLength={120} autoFocus className={inputClasses} />
        </Field>
        <Field label="Phone (optional)">
          <input value={phone} onChange={(event) => typing(() => setPhone(event.target.value))} inputMode="tel" placeholder="0911 234 567" className={inputClasses} />
        </Field>
        <Field label="We borrowed, ETB" isRequired>
          <input value={amount} onChange={(event) => typing(() => setAmount(decimalText(event.target.value)))} inputMode="decimal" placeholder="50000" className={inputClasses} />
        </Field>
        <Field label="On" isRequired>
          <input type="date" value={borrowedOn} max={todayInShop()} onChange={(event) => typing(() => setBorrowedOn(event.target.value))} className={inputClasses} />
        </Field>
      </div>
      <MethodSelect value={chosenMethod || cash?.id || ""} onChange={setMethod} label="The money came in as" />
      <Field label="Note (optional)">
        <input value={note} onChange={(event) => typing(() => setNote(event.target.value))} placeholder="Family loan, no interest" maxLength={300} className={inputClasses} />
      </Field>
    </FormDialog>
  );
}

/** Pay back (not more than we owe), or borrow more from the same lender */
export function LoanEntryDialog({ lender, kind, onClose, onDone }: { lender: Lender; kind: LoanEntryKind; onClose: () => void; onDone: (message: string) => void }) {
  const { cash } = useMethods();
  const [amount, setAmount] = useState("");
  const [onDate, setOnDate] = useState(todayInShop());
  const [chosenMethod, setMethod] = useState("");
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [add, { isLoading, error }] = useAddLoanEntryMutation();
  const isRepay = kind === "repaid";
  const typing = (apply: () => void) => (apply(), setLocalError(""));

  const submit = async () => {
    const value = Number(amount);
    if (!(value > 0)) return setLocalError("Enter the amount.");
    if (isRepay && Math.round(value * 100) > Math.round(lender.owed * 100)) return setLocalError(`We owe ${lender.name} only ${formatPrice(lender.owed)}.`);
    if (!onDate || onDate > todayInShop()) return setLocalError("The date can't be in the future.");
    const result = await add({ lenderId: lender.id, kind, amount: value, onDate, methodId: chosenMethod || cash?.id || undefined, note: note.trim() || null });
    if (result.data) onDone(isRepay ? `${formatPrice(value)} paid back to ${lender.name}.` : `${formatPrice(value)} more borrowed from ${lender.name}.`);
  };

  return (
    <FormDialog
      title={isRepay ? `Pay back ${lender.name}` : `Borrow more from ${lender.name}`}
      submitLabel={isRepay ? "Save payment" : "Save"}
      isLoading={isLoading}
      error={localError || getErrorMessage(error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">We owe {lender.name} {formatPrice(lender.owed)} now.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={isRepay ? "Paid back, ETB" : "Borrowed, ETB"} isRequired>
          <span className="flex gap-2">
            <input value={amount} onChange={(event) => typing(() => setAmount(decimalText(event.target.value)))} inputMode="decimal" autoFocus className={inputClasses} />
            {isRepay && (
              <button
                type="button"
                onClick={() => typing(() => setAmount(String(lender.owed)))}
                className="h-11 shrink-0 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:h-10"
              >
                All
              </button>
            )}
          </span>
        </Field>
        <Field label="On" isRequired>
          <input type="date" value={onDate} max={todayInShop()} onChange={(event) => typing(() => setOnDate(event.target.value))} className={inputClasses} />
        </Field>
      </div>
      <MethodSelect value={chosenMethod || cash?.id || ""} onChange={setMethod} label={isRepay ? "Paid by" : "The money came in as"} />
      <Field label="Note (optional)">
        <input value={note} onChange={(event) => typing(() => setNote(event.target.value))} placeholder={isRepay ? "From this month's profit" : ""} maxLength={300} className={inputClasses} />
      </Field>
      {isRepay && <p className="text-xs text-gray-500">Paying back is not an expense: it doesn&apos;t lower the profit. It is paid from the profit.</p>}
    </FormDialog>
  );
}

/** Name, phone and note */
export function EditLenderDialog({ lender, onClose, onDone }: { lender: Lender; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(lender.name);
  const [phone, setPhone] = useState(lender.phone ?? "");
  const [note, setNote] = useState(lender.note ?? "");
  const [localError, setLocalError] = useState("");
  const [update, { isLoading, error }] = useUpdateLenderMutation();

  const submit = async () => {
    if (name.trim().length < 2) return setLocalError("Enter the lender's name.");
    if (phone.trim() && !isPhone(phone)) return setLocalError("Enter the phone like 0911 234 567, or leave it empty.");
    const result = await update({ id: lender.id, name: name.trim(), phone: phone.trim() || null, note: note.trim() || null });
    if (result.data) onDone();
  };

  return (
    <FormDialog title="Edit lender" submitLabel="Save" isLoading={isLoading} error={localError || getErrorMessage(error)} onSubmit={submit} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Lender's name" isRequired>
          <input value={name} onChange={(event) => (setName(event.target.value), setLocalError(""))} maxLength={120} className={inputClasses} />
        </Field>
        <Field label="Phone (optional)">
          <input value={phone} onChange={(event) => (setPhone(event.target.value), setLocalError(""))} inputMode="tel" placeholder="0911 234 567" className={inputClasses} />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} className={inputClasses} />
      </Field>
    </FormDialog>
  );
}
