import type { MethodRef } from "./company-lists";

export type LoanEntryKind = "borrowed" | "repaid";

export interface Lender {
  id: string;
  name: string;
  phone: string | null;
  note: string | null;
  /** Everything we borrowed from them */
  borrowed: number;
  /** Everything we paid back */
  repaid: number;
  /** We still owe: borrowed − repaid */
  owed: number;
  lastBorrowedOn: string | null;
  lastRepaidOn: string | null;
  createdAt: string;
}

export interface LoanEntry {
  id: string;
  kind: LoanEntryKind;
  amount: number;
  onDate: string;
  method: MethodRef | null;
  note: string | null;
  by: string | null;
  createdAt: string;
}

export interface LenderDetail extends Lender {
  entries: LoanEntry[];
}

export interface LendersSummary {
  owed: number;
  lendersOwed: number;
  borrowed: number;
  repaid: number;
  thisMonth: { from: string; to: string; repaid: number; netProfit: number };
}

export type LenderStatusFilter = "all" | "open" | "paid";
