"use client";

import clsx from "clsx";
import { inputClasses } from "@/components/inventory/field";
import { decimalText } from "@/lib/numbers";
import { useGetSettingsQuery } from "@/store/api/settings.api";

/** The hostess price while typing: off, or the ETB paid per unit */
export interface HostessForm {
  isOn: boolean;
  priceText: string;
}

export const hostessFormOf = (price: number | null | undefined): HostessForm => ({ isOn: price !== null && price !== undefined, priceText: price ? String(price) : "" });

/** What a new order starts with: the Settings hostess price when it's on */
export const useDefaultHostess = (): HostessForm => {
  const settings = useGetSettingsQuery().data?.data;
  return settings ? hostessFormOf(settings.hostessEnabled ? settings.hostessPrice : null) : hostessFormOf(null);
};

/** The hostess price to send (null = off), or what is wrong */
export const toHostessPrice = (form: HostessForm): number | null | string => {
  if (!form.isOn) return null;
  const price = Number(form.priceText);
  if (!form.priceText.trim() || !(price >= 0)) return "Enter the hostess price for one unit.";
  if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) return "A price has at most 2 decimals.";
  return price;
};

/** "Add hostess price": a price per unit, paid to the person who brings the goods, added to every product of the order */
export function HostessField({ value, onChange }: { value: HostessForm; onChange: (value: HostessForm) => void }) {
  return (
    <div className="space-y-2 rounded-lg border border-gray-200 p-3">
      <label className="flex cursor-pointer items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={value.isOn}
          onChange={(event) => onChange({ ...value, isOn: event.target.checked })}
          className="mt-0.5 size-4 shrink-0 accent-brand-600"
        />
        <span>
          <span className="font-medium text-gray-900">Add hostess price</span>
          <span className="block text-gray-500">Paid for each unit to the person who brings the goods. It&apos;s added to the price of every product on this order.</span>
        </span>
      </label>
      {value.isOn && (
        <label className="block sm:max-w-xs">
          <span className="mb-1.5 block text-sm font-medium text-gray-700">
            Hostess price for one unit <span className="text-red-600">*</span>
          </span>
          <div className="relative">
            <input
              inputMode="decimal"
              value={value.priceText}
              onChange={(event) => onChange({ ...value, priceText: decimalText(event.target.value) })}
              placeholder="300"
              className={clsx(inputClasses, "pr-12")}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">ETB</span>
          </div>
        </label>
      )}
    </div>
  );
}
