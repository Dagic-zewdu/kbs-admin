"use client";

import clsx from "clsx";
import { useState } from "react";
import { inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { decimalText } from "@/lib/numbers";
import { useUpdateOrderLineMutation } from "@/store/api/orders.api";
import type { OrderCurrency, OrderLine } from "@/types/order";
import { formatMoney } from "./money";

/** The supplier price to send: a number, null (not known), or what is wrong */
export const toSupplierPrice = (text: string): number | null | string => {
  if (!text.trim()) return null;
  const price = Number(text);
  if (!(price >= 0)) return "Enter the supplier price as a number.";
  if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) return "A price has at most 2 decimals.";
  return price;
};

/** Supplier profit for one unit, in ETB: their price − our price */
export const profitOf = (supplierText: string, ourPrice: number | null, rate: number | null) => {
  const supplier = toSupplierPrice(supplierText);
  if (typeof supplier !== "number" || ourPrice === null || !(ourPrice > 0) || !rate) return null;
  return Math.round((supplier - ourPrice) * rate * 100) / 100;
};

/** Profit in ETB, green when the supplier earns, red when they sell under our price */
export function ProfitText({ value, className }: { value: number; className?: string }) {
  return <span className={clsx(value > 0 ? "text-emerald-700" : value < 0 ? "text-red-700" : "text-gray-600", className)}>{value > 0 ? "+" : ""}{formatMoney(value)}</span>;
}

/** Optional: what the supplier charges for one unit, in the product's currency */
export function SupplierPriceInput({
  value,
  onChange,
  currency,
  ourPrice,
  rate,
}: {
  value: string;
  onChange: (value: string) => void;
  currency: OrderCurrency;
  /** Our price of one unit, in the same currency */
  ourPrice: number | null;
  /** ETB for 1 unit of the currency (1 for ETB) */
  rate: number | null;
}) {
  const profit = profitOf(value, ourPrice, rate);
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">Supplier price (optional)</span>
      <div className="relative">
        {currency === "USD" && <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-500">$</span>}
        <input
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(decimalText(event.target.value))}
          placeholder="What the supplier charges"
          className={clsx(inputClasses, currency === "USD" ? "pl-7" : "pr-12")}
        />
        {currency === "ETB" && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">ETB</span>}
      </div>
      <span className="mt-1 block text-xs text-gray-500">
        {profit !== null ? (
          <>
            Supplier profit: <ProfitText value={profit} /> for one unit
          </>
        ) : (
          "When the supplier tells you their price. The total and the stock cost use it."
        )}
      </span>
    </label>
  );
}

/** Enter or change the supplier's price on its own (also on a completed order) */
export function SupplierPriceDialog({ orderId, line, onClose, onDone }: { orderId: string; line: OrderLine; onClose: () => void; onDone: (message: string) => void }) {
  const [text, setText] = useState(line.supplierPrice === null ? "" : String(line.supplierPrice));
  const [localError, setLocalError] = useState("");
  const [update, updateState] = useUpdateOrderLineMutation();
  const submit = async () => {
    const supplierPrice = toSupplierPrice(text);
    if (typeof supplierPrice === "string") return setLocalError(supplierPrice);
    setLocalError("");
    const result = await update({ orderId, lineId: line.id, supplierPrice });
    if (result.data) onDone(supplierPrice === null ? "Supplier price removed." : `Supplier price of ${line.name} saved.`);
  };
  return (
    <FormDialog
      title={`Supplier price · ${line.name}`}
      submitLabel="Save"
      isLoading={updateState.isLoading}
      error={localError || getErrorMessage(updateState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <p className="text-sm text-gray-600">
        Our price: <strong className="font-semibold text-gray-900">{formatMoney(line.unitPrice, line.currency)}</strong> for one unit. Leave it empty if you don&apos;t know it yet.
      </p>
      <SupplierPriceInput value={text} onChange={setText} currency={line.currency} ourPrice={line.unitPrice} rate={line.currency === "USD" ? line.rate : 1} />
    </FormDialog>
  );
}
