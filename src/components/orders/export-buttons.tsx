"use client";

import { FileSpreadsheet, FileText } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { API_V1_URL } from "@/config/env";
import { useAppSelector } from "@/store/hooks";

/** Downloads the order as a PDF (for the supplier) or a CSV (for spreadsheets) */
export function ExportButtons({ orderId, fileName, onError }: { orderId: string; fileName: string; onError: (message: string) => void }) {
  const token = useAppSelector((state) => state.auth.token);
  const [busy, setBusy] = useState<"pdf" | "csv" | null>(null);

  const download = async (format: "pdf" | "csv") => {
    setBusy(format);
    onError("");
    try {
      const response = await fetch(`${API_V1_URL}/admin/orders/${orderId}/export?format=${format}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error();
      // The server's file name header isn't readable across sites, so it's named here the same way
      const name = `${fileName.replace(/[^\w-]+/g, "-").replace(/-+$/, "")}.${format}`;
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      onError(`The ${format.toUpperCase()} couldn't be made. Try again.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => download("pdf")} isLoading={busy === "pdf"} disabled={busy !== null}>
        <FileText className="size-4" aria-hidden /> PDF
      </Button>
      <Button type="button" variant="secondary" onClick={() => download("csv")} isLoading={busy === "csv"} disabled={busy !== null}>
        <FileSpreadsheet className="size-4" aria-hidden /> CSV
      </Button>
    </>
  );
}
