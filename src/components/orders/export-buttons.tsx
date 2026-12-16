"use client";

import clsx from "clsx";
import { FileSpreadsheet, FileText, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/inventory/form-dialog";
import { API_V1_URL } from "@/config/env";
import { useAppSelector } from "@/store/hooks";

type SupplierFormat = "supplier-csv" | "supplier";
type Format = SupplierFormat | "pdf" | "csv";
const files: Record<Format, { name: string; ending: string }> = {
  "supplier-csv": { name: "supplier's file", ending: "-supplier.csv" },
  supplier: { name: "supplier's file", ending: "-supplier.xlsx" },
  pdf: { name: "PDF", ending: ".pdf" },
  csv: { name: "CSV", ending: ".csv" },
};
const supplierFormats: { value: SupplierFormat; label: string; hint: string }[] = [
  { value: "supplier-csv", label: "CSV", hint: "Easy to open. After it's saved, the total doesn't change by itself anymore." },
  { value: "supplier", label: "Excel (.xlsx)", hint: "The total keeps adding up after saving." },
];

/** Downloads the order: the file the supplier fills in (CSV or Excel), a PDF, or a CSV with every column */
export function ExportButtons({ orderId, fileName, onError }: { orderId: string; fileName: string; onError: (message: string) => void }) {
  const token = useAppSelector((state) => state.auth.token);
  const [busy, setBusy] = useState<Format | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  const [supplierFormat, setSupplierFormat] = useState<SupplierFormat>("supplier-csv");

  const download = async (format: Format) => {
    setBusy(format);
    onError("");
    try {
      const response = await fetch(`${API_V1_URL}/admin/orders/${orderId}/export?format=${format}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error();
      // The server's file name header isn't readable across sites, so it's named here the same way
      const name = `${fileName.replace(/[^\w-]+/g, "-").replace(/-+$/, "")}${files[format].ending}`;
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      onError(`The ${files[format].name} couldn't be made. Try again.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setIsChoosing(true)} disabled={busy !== null} title="File for the supplier to fill in the prices">
        <Send className="size-4" aria-hidden /> For supplier
      </Button>
      <Button type="button" variant="secondary" onClick={() => download("pdf")} isLoading={busy === "pdf"} disabled={busy !== null}>
        <FileText className="size-4" aria-hidden /> PDF
      </Button>
      <Button type="button" variant="secondary" onClick={() => download("csv")} isLoading={busy === "csv"} disabled={busy !== null}>
        <FileSpreadsheet className="size-4" aria-hidden /> CSV
      </Button>
      {isChoosing && (
        <FormDialog
          title="File for the supplier"
          submitLabel="Download"
          isLoading={busy !== null}
          error=""
          onSubmit={async () => {
            await download(supplierFormat);
            setIsChoosing(false);
          }}
          onClose={() => setIsChoosing(false)}
        >
          <p className="text-sm text-gray-600">The supplier fills in the prices and the last row adds them up, in Excel or Google Sheets. Use Import when you get the file back.</p>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">File type</legend>
            {supplierFormats.map(({ value, label, hint }) => (
              <label
                key={value}
                className={clsx(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm",
                  supplierFormat === value ? "border-brand-600 bg-brand-50/50" : "border-gray-300 hover:border-brand-300",
                )}
              >
                <input type="radio" name="supplier-format" value={value} checked={supplierFormat === value} onChange={() => setSupplierFormat(value)} className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand-600" />
                <span>
                  <span className="block font-medium text-gray-900">{label}</span>
                  <span className="mt-0.5 block text-xs text-gray-600">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </FormDialog>
      )}
    </>
  );
}
