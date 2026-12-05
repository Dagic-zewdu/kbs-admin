"use client";

import { BellRing } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/api-error";
import { wholeText } from "@/lib/numbers";
import { useUpdateSettingsMutation } from "@/store/api/settings.api";
import type { CompanySettings } from "@/types/settings";

/** The low-stock alert new products start with; each product can change its own in Inventory */
export function StockSettings({ saved, canEdit }: { saved: CompanySettings; canEdit: boolean }) {
  const [levelText, setLevelText] = useState(String(saved.defaultLowStockLevel));
  const [notice, setNotice] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const [update, { isLoading, error, reset }] = useUpdateSettingsMutation();
  const level = Number(levelText || 0);
  const isChanged = levelText !== "" && level !== saved.defaultLowStockLevel;

  const save = async (applyLowStockToAll: boolean) => {
    setNotice("");
    const result = await update({ defaultLowStockLevel: level, ...(applyLowStockToAll ? { applyLowStockToAll } : {}) });
    setIsConfirming(false);
    if (result.data) setNotice(applyLowStockToAll ? `Every product now alerts at ${level}.` : "Saved. New products will alert at this.");
  };

  return (
    <section id="stock" className="max-w-2xl space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <BellRing className="size-4 text-gray-400" aria-hidden /> Low-stock alert
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          A product shows as <span className="font-medium text-amber-700">low</span> when its units in stock are at or under this number. New products start with it; you
          can change each product&apos;s own number on its stock page in Inventory. 0 = no alert.
        </p>
      </div>
      {!canEdit && <p className="text-sm text-gray-600">Only a super admin can change this.</p>}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}
      <fieldset disabled={!canEdit || isLoading} className="space-y-4">
        <div className="max-w-40">
          <Input
            label="Default alert at (units)"
            inputMode="numeric"
            maxLength={6}
            value={levelText}
            onChange={(event) => {
              setLevelText(wholeText(event.target.value).slice(0, 6));
              setNotice("");
              reset();
            }}
          />
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" isLoading={isLoading && !isConfirming} disabled={!isChanged} onClick={() => save(false)}>
              Save for new products
            </Button>
            <Button type="button" variant="secondary" disabled={levelText === ""} onClick={() => setIsConfirming(true)}>
              Set every product to {levelText === "" ? "…" : level}
            </Button>
          </div>
        )}
      </fieldset>
      <ConfirmDialog
        open={isConfirming}
        title={`Set every product's alert to ${level}?`}
        description="Every product and variation you have will alert at this number, including the ones you changed by hand. New products will start with it too."
        confirmLabel="Set every product"
        isLoading={isLoading}
        onConfirm={() => save(true)}
        onCancel={() => setIsConfirming(false)}
      />
    </section>
  );
}
