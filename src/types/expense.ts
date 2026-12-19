import type { MethodRef } from "./company-lists";

export type ExpenseKind = "business" | "owner";

export const expenseKindLabels: Record<ExpenseKind, string> = { business: "Business", owner: "Owner's own" };

export interface ExpenseType {
  id: string;
  name: string;
  isActive: boolean;
}

export interface Expense {
  id: string;
  /** YYYY-MM-DD */
  spentOn: string;
  type: { id: string; name: string | null };
  kind: ExpenseKind;
  amount: number;
  method: MethodRef | null;
  note: string | null;
  receipt: { id: string; url: string } | null;
  by: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpensePage {
  items: Expense[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: { total: number; business: number; owner: number; byType: { typeId: string; name: string; total: number }[] };
}

export interface ExpenseRequest {
  spentOn?: string;
  typeId: string;
  kind: ExpenseKind;
  amount: number;
  methodId?: string;
  note?: string | null;
  receiptFileId?: string | null;
}

export interface NetProfit {
  from: string;
  to: string;
  sales: number;
  salesProfit: number;
  profitWaiting: number;
  expenses: number;
  businessExpenses: number;
  ownerExpenses: number;
  /** salesProfit − expenses */
  netProfit: number;
  tithe: { rate: number; due: number; paid: number } | null;
  netAfterTithe: number;
}
