"use client";

import clsx from "clsx";
import { PlaneLanding } from "lucide-react";
import { useState } from "react";
import { inputClasses } from "@/components/inventory/field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { decimalText } from "@/lib/numbers";
import { useUpdateSettingsMutation } from "@/store/api/settings.api";
import type { CompanySettings } from "@/types/settings";

/** The hostess price new supplier orders start with: on or off, and ETB per unit */
export function HostessSettings({ saved, canEdit }: { saved: CompanySettings; canEdit: boolean }) {
  const [isOn, setIsOn] = useState(saved.hostessEnabled);
  const [priceText, setPriceText] = useState(String(saved.hostessPrice));
  const [notice, setNotice] = useState("");
  const [localError, setLocalError] = useState("");
  const [update, { isLoading, error, reset }] = useUpdateSettingsMutation();
  const price = Number(priceText);
  const isChanged = isOn !== saved.hostessEnabled || (priceText !== "" && price !== saved.hostessPrice);

  const save = async () => {
    setNotice("");
    if (priceText.trim() === "" || !(price >= 0)) return setLocalError("Enter the hostess price for one unit.");
    if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) return setLocalError("A price has at most 2 decimals.");
    setLocalError("");
    const result = await update({ hostessEnabled: isOn, hostessPrice: price });
    if (result.data) setNotice(isOn ? "Saved. New supplier orders get this hostess price." : "Saved. New supplier orders start without a hostess price.");
  };
  const change = () => {
    setNotice("");
    setLocalError("");
    reset();
  };

  return (
    <section id="hostess" className="max-w-2xl space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <PlaneLanding className="size-4 text-gray-400" aria-hidden /> Hostess price
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Paid for each unit to the person who brings the goods. New supplier orders start with it, and it&apos;s added to every product&apos;s price. You can change it on
          each order, and for each product on an order.
        </p>
      </div>
      {!canEdit && <p className="text-sm text-gray-600">Only a super admin can change this.</p>}
      {(localError || error) && <Alert>{localError || getErrorMessage(error)}</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}
      <fieldset disabled={!canEdit || isLoading} className="space-y-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" checked={isOn} onChange={(event) => (setIsOn(event.target.checked), change())} className="size-4 accent-brand-600" />
          <span className="font-medium text-gray-900">Add the hostess price to new orders</span>
        </label>
        <label className="block max-w-56">
          <span className="mb-1.5 block text-sm font-medium text-gray-700">Hostess price for one unit</span>
          <div className="relative">
            <input
              inputMode="decimal"
              value={priceText}
              onChange={(event) => (setPriceText(decimalText(event.target.value)), change())}
              className={clsx(inputClasses, "pr-12")}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">ETB</span>
          </div>
        </label>
        {canEdit && (
          <Button type="button" isLoading={isLoading} disabled={!isChanged} onClick={save}>
            Save
          </Button>
        )}
      </fieldset>
    </section>
  );
}
