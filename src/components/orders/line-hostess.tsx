"use client";

import clsx from "clsx";
import { inputClasses } from "@/components/inventory/field";
import { decimalText } from "@/lib/numbers";
import { formatMoney } from "./money";

/** A product's own hostess price to send: a number, null (use the order's), or what is wrong */
export const toHostessText = (text: string): number | null | string => {
  if (!text.trim()) return null;
  const price = Number(text);
  if (!(price >= 0)) return "Enter the hostess price as a number.";
  if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) return "A price has at most 2 decimals.";
  return price;
};

/** Optional: a hostess price for this product only; empty = the order's */
export function LineHostessInput({ value, onChange, orderHostess }: { value: string; onChange: (value: string) => void; orderHostess: number | null }) {
  return (
    <label className="block sm:max-w-xs">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">Hostess price for this product (optional)</span>
      <div className="relative">
        <input
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(decimalText(event.target.value))}
          placeholder={orderHostess ? String(orderHostess) : "0"}
          className={clsx(inputClasses, "pr-12")}
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">ETB</span>
      </div>
      <span className="mt-1 block text-xs text-gray-500">
        For one unit. Empty = the order&apos;s {orderHostess ? formatMoney(orderHostess) : "hostess price (none)"}.
      </span>
    </label>
  );
}
