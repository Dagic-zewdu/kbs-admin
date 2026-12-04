import { SHOP_TIME_ZONE } from "./labels";

/**
 * How close an expiry date is, as the inventory alerts count it (Ethiopian today):
 *   expired · within 3 months (urgent) · within 6 months · later
 */
export type ExpiryLevel = "expired" | "3m" | "6m" | "ok";

const todayEt = () => new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TIME_ZONE }).format(new Date());

/** "2026-12-04" + n months, as the database adds them (a short month ends on its last day) */
const addMonths = (day: string, months: number) => {
  const [year, month, date] = day.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date, last));
  return target.toISOString().slice(0, 10);
};

export const expiryLevel = (expiryDate: string | null): ExpiryLevel => {
  if (!expiryDate) return "ok";
  const today = todayEt();
  if (expiryDate < today) return "expired";
  if (expiryDate <= addMonths(today, 3)) return "3m";
  if (expiryDate <= addMonths(today, 6)) return "6m";
  return "ok";
};

/** "in 12 days", "in 2 months" */
export const expiresIn = (expiryDate: string) => {
  const days = Math.round((Date.parse(`${expiryDate}T00:00:00Z`) - Date.parse(`${todayEt()}T00:00:00Z`)) / 86_400_000);
  if (days < 0) return "expired";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 45) return `in ${days} days`;
  return `in ${Math.round(days / 30.4)} months`;
};

export const expiryStyles: Record<Exclude<ExpiryLevel, "ok">, { badge: string; text: string; label: string }> = {
  expired: { badge: "bg-red-50 text-red-700 ring-red-200", text: "text-red-700", label: "Expired" },
  "3m": { badge: "bg-orange-50 text-orange-800 ring-orange-200", text: "text-orange-700", label: "Expires within 3 months" },
  "6m": { badge: "bg-yellow-50 text-yellow-800 ring-yellow-200", text: "text-yellow-700", label: "Expires within 6 months" },
};
