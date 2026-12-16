"use client";

import clsx from "clsx";
import { inputClasses } from "@/components/inventory/field";
import { decimalText } from "@/lib/numbers";
import type { DiscountKind } from "@/types/discount";

/** How much off: ETB or %, and the number */
export function DiscountInput({
  type,
  value,
  onChange,
  label = "Discount",
}: {
  type: DiscountKind;
  value: string;
  onChange: (update: { type?: DiscountKind; value?: string }) => void;
  label?: string;
}) {
  return (
    <div className="flex gap-2">
      <div className="flex shrink-0 rounded-lg border border-gray-300 bg-white p-0.5 text-sm">
        {(["amount", "percent"] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={type === item}
            onClick={() => onChange({ type: item })}
            className={clsx("min-h-9 rounded-md px-3 font-medium", type === item ? "bg-brand-600 text-white" : "text-gray-600")}
          >
            {item === "amount" ? "ETB" : "%"}
          </button>
        ))}
      </div>
      <input
        inputMode="decimal"
        value={value}
        aria-label={label}
        placeholder={type === "amount" ? "300" : "10"}
        onChange={(event) => onChange({ value: decimalText(event.target.value) })}
        className={inputClasses}
      />
    </div>
  );
}
