import type { MethodRef } from "./company-lists";

export type TitheStatus = "paid" | "partial" | "unpaid" | "none";

export interface TitheDay {
  /** YYYY-MM-DD */
  day: string;
  sales: number;
  profit: number;
  due: number;
  paid: number;
  left: number;
  status: TitheStatus;
}

export interface TithePage {
  settings: { enabled: boolean; rate: number; startDate: string | null };
  summary: { due: number; paid: number; left: number; paidAhead: number };
  items: TitheDay[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TithePayment {
  id: string;
  amount: number;
  paidOn: string;
  method: MethodRef | null;
  forFrom: string | null;
  forTo: string | null;
  note: string | null;
  by: string | null;
  createdAt: string;
}
