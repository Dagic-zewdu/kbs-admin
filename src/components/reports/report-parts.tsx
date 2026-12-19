import clsx from "clsx";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatPrice } from "@/lib/labels";

export const money = (value: number) => formatPrice(Math.round(value * 100) / 100);
export const percentText = (value: number | null) => (value === null ? "—" : `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`);

/** % change against the period before; "higher is better" decides the colour */
export function Change({ now, before, goodWhenUp = true }: { now: number; before: number; goodWhenUp?: boolean }) {
  if (before === 0 && now === 0) return <span className="text-gray-400">—</span>;
  if (before === 0) return <span className="text-gray-500">new</span>;
  const percent = ((now - before) / Math.abs(before)) * 100;
  const isUp = percent >= 0;
  const Icon = isUp ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={clsx("inline-flex items-center gap-0.5 font-medium whitespace-nowrap", Math.abs(percent) < 0.5 ? "text-gray-500" : isUp === goodWhenUp ? "text-emerald-700" : "text-red-700")}>
      <Icon className="size-3.5" aria-hidden />
      {Math.abs(percent).toLocaleString(undefined, { maximumFractionDigits: 0 })}%<span className="sr-only">{isUp ? " up" : " down"}</span>
    </span>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: React.ReactNode; tone?: "good" | "bad" | "warn" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className={clsx("mt-1 text-lg font-semibold tabular-nums", tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-700" : tone === "warn" ? "text-amber-800" : "text-gray-900")}>{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-gray-500">{hint}</dd>}
    </div>
  );
}

export function Section({ title, description, children, action }: { title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const monthLabel = (month: string, isLong = false) =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB", isLong ? { month: "long", year: "numeric", timeZone: "UTC" } : { month: "short", timeZone: "UTC" });

export const productName = (row: { productName: string; variationName: string | null }) => [row.productName, row.variationName].filter(Boolean).join(" · ");

export function Loading() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="h-24 animate-pulse rounded-xl border border-gray-200 bg-gray-50" />
      ))}
    </div>
  );
}
