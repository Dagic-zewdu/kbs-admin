import type { OrderCurrency } from "@/types/order";

const two = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1450 → "1,450.00 ETB"; 12.5 USD → "$12.50" */
export const formatMoney = (value: number, currency: OrderCurrency = "ETB") => (currency === "USD" ? `$${two(value)}` : `${two(value)} ETB`);
