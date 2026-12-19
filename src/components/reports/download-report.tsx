"use client";

import clsx from "clsx";
import { Download } from "lucide-react";
import { useState } from "react";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Button } from "@/components/ui/button";
import { API_V1_URL } from "@/config/env";
import { useAppSelector } from "@/store/hooks";

type Format = "pdf" | "xlsx";
/** The tab's name on the server */
const TYPES: Record<string, string> = { health: "health", expenses: "expenses", loans: "loans", products: "products", sales: "sales", money: "money", suppliers: "suppliers", categories: "categories" };

function Choice<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { value: T; label: string; hint: string }[]; onChange: (value: T) => void }) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-1.5 text-sm font-medium text-gray-700">{name}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={clsx("flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm", value === option.value ? "border-brand-600 bg-brand-50/50" : "border-gray-300 hover:border-brand-300")}
        >
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand-600" />
          <span>
            <span className="block font-medium text-gray-900">{option.label}</span>
            <span className="mt-0.5 block text-xs text-gray-600">{option.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** This report or the full report, as PDF or Excel, for the dates shown */
export function DownloadReport({ tab, tabLabel, range }: { tab: string; tabLabel: string; range: { from: string; to: string } }) {
  const token = useAppSelector((state) => state.auth.token);
  const [isOpen, setIsOpen] = useState(false);
  const [what, setWhat] = useState<"tab" | "all">("tab");
  const [format, setFormat] = useState<Format>("pdf");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  const download = async () => {
    const type = what === "all" ? "all" : TYPES[tab];
    setIsBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ type, format, from: range.from, to: range.to });
      const response = await fetch(`${API_V1_URL}/admin/reports/export?${params}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error();
      // The server's file name header isn't readable across sites, so it's named here the same way
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `report-${type === "all" ? "full" : type}-${range.from}-to-${range.to}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setIsOpen(false);
    } catch {
      setError("The file couldn't be made. Try again.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setIsOpen(true)}>
        <Download className="size-4" aria-hidden /> Download
      </Button>
      {isOpen && (
        <FormDialog title="Download the report" submitLabel="Download" isLoading={isBusy} error={error} onSubmit={download} onClose={() => setIsOpen(false)}>
          <Choice
            name="What"
            value={what}
            onChange={setWhat}
            options={[
              { value: "tab", label: tabLabel, hint: "This report only." },
              { value: "all", label: "Full report", hint: "Every report in one file." },
            ]}
          />
          <Choice
            name="File"
            value={format}
            onChange={setFormat}
            options={[
              { value: "pdf", label: "PDF", hint: "To print or send. Letters other than Latin show as ?." },
              { value: "xlsx", label: "Excel (.xlsx)", hint: "To work with the numbers. One sheet per report." },
            ]}
          />
          <p className="text-xs text-gray-500">{tab === "money" && what === "tab" ? "Money owed is for today." : `For ${range.from} to ${range.to}.`}</p>
        </FormDialog>
      )}
    </>
  );
}
