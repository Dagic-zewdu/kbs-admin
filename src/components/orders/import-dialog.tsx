"use client";

import { AlertTriangle, FileUp, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { useImportSupplierFileMutation, usePreviewSupplierFileMutation } from "@/store/api/orders.api";
import { formatMoney } from "./money";

const count = (value: number, one: string, many = `${one}s`) => `${value} ${value === 1 ? one : many}`;

/** The file the supplier filled in: choose it, see what changes, then save it on the order */
export function ImportDialog({ orderId, onClose, onDone }: { orderId: string; onClose: () => void; onDone: (message: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState("");
  const [preview, previewState] = usePreviewSupplierFileMutation();
  const [save, saveState] = useImportSupplierFileMutation();
  const plan = previewState.data?.data;
  const changes = plan ? plan.updates.length + plan.additions.length : 0;

  const choose = async (chosen: File | undefined) => {
    if (!chosen) return;
    setLocalError("");
    saveState.reset();
    setFile(chosen);
    await preview({ orderId, file: chosen });
  };

  const submit = async () => {
    if (!file || !plan) return setLocalError("Choose the file first.");
    if (!changes) return setLocalError("There is nothing to change in this file.");
    const result = await save({ orderId, file });
    if (!result.data) return;
    const { updates, additions, problems } = result.data.data;
    onDone(
      [updates.length && `${count(updates.length, "product")} updated`, additions.length && `${count(additions.length, "product")} added`, problems.length && `${count(problems.length, "row")} skipped`]
        .filter(Boolean)
        .join(", ") + ".",
    );
  };

  return (
    <FormDialog
      title="Import the supplier's file"
      submitLabel={changes ? `Import ${count(changes, "change")}` : "Import"}
      isLoading={saveState.isLoading}
      error={localError || getErrorMessage(previewState.error || saveState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <p className="text-sm text-gray-600">
        The Excel file you downloaded with “For supplier”, filled in (.xlsx or .csv). Rows with an order product ID update that product. Rows without one are added as new products.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
        aria-label="Supplier's file"
        className="sr-only"
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = ""; // the same file can be chosen again after a change
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()} disabled={previewState.isLoading || saveState.isLoading}>
          <FileUp className="size-4" aria-hidden /> {file ? "Choose another file" : "Choose the file"}
        </Button>
        {file && <span className="min-w-0 text-sm break-all text-gray-700">{file.name}</span>}
        {previewState.isLoading && <Loader2 className="size-5 animate-spin text-brand-600" aria-label="Reading the file" />}
      </div>

      {plan && (
        <div className="max-h-[50vh] space-y-4 overflow-y-auto text-sm">
          {plan.updates.length > 0 && (
            <section>
              <h3 className="font-semibold text-gray-900">{count(plan.updates.length, "product")} updated</h3>
              <ul className="mt-1 divide-y divide-gray-100 rounded-lg border border-gray-200">
                {plan.updates.map((item) => (
                  <li key={item.lineId} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 px-3 py-2">
                    <span className="min-w-0">
                      <span className="block break-words text-gray-900">{item.name}</span>
                      <span className="text-xs text-gray-500">{item.code}</span>
                    </span>
                    <span className="text-right tabular-nums">
                      {item.supplierPrice && (
                        <span className="block text-gray-900">
                          {item.supplierPrice.from !== null && <span className="text-gray-400 line-through">{formatMoney(item.supplierPrice.from, item.currency)}</span>}{" "}
                          <strong className="font-semibold">{formatMoney(item.supplierPrice.to, item.currency)}</strong>
                        </span>
                      )}
                      {item.quantity && (
                        <span className="block text-xs font-medium text-amber-800">
                          Quantity {item.quantity.from} → {item.quantity.to}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plan.additions.length > 0 && (
            <section>
              <h3 className="font-semibold text-gray-900">{count(plan.additions.length, "new product")} added to the order</h3>
              <ul className="mt-1 divide-y divide-gray-100 rounded-lg border border-gray-200">
                {plan.additions.map((item) => (
                  <li key={item.row} className="flex flex-wrap justify-between gap-x-4 px-3 py-2">
                    <span className="min-w-0 break-words text-gray-900">{item.name}</span>
                    <span className="text-right text-gray-900 tabular-nums">
                      {item.quantity} × {item.supplierPrice === null ? "no price yet" : formatMoney(item.supplierPrice, item.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plan.unchanged > 0 && <p className="text-gray-500">{count(plan.unchanged, "product")} without a change.</p>}
          {plan.problems.length > 0 && (
            <section className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <h3 className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4 shrink-0" aria-hidden /> To check: {count(plan.problems.length, "row")}
              </h3>
              <ul className="mt-1 space-y-1">
                {plan.problems.map((item, index) => (
                  <li key={index}>
                    Row {item.row}
                    {(item.name || item.id) && ` (${item.name || item.id})`}: {item.message}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </FormDialog>
  );
}
