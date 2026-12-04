import clsx from "clsx";
import { AlertTriangle } from "lucide-react";
import { expiresIn, expiryLevel, expiryStyles } from "@/lib/expiry-level";

/** "Expires in 2 months" with the alert colour: orange within 3 months, yellow within 6, red when expired. Nothing when later. */
export function ExpiryBadge({ date, className }: { date: string | null; className?: string }) {
  const level = expiryLevel(date);
  if (!date || level === "ok") return null;
  const style = expiryStyles[level];
  return (
    <span className={clsx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", style.badge, className)} title={style.label}>
      <AlertTriangle className="size-3" aria-hidden />
      {level === "expired" ? "Expired" : `Expires ${expiresIn(date)}`}
    </span>
  );
}
