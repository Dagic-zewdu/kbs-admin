export type DashboardBucket = "day" | "week" | "month";

export interface DashboardMoney {
  /** What customers pay, same as the Sales page */
  sales: number;
  salesCount: number;
  unitsSold: number;
  /** Of the sales paid in full */
  profit: number;
  /** Of the sales not paid in full yet */
  profitWaiting: number;
  expenses: number;
  businessExpenses: number;
  ownerExpenses: number;
  /** profit − expenses */
  netProfit: number;
  vat: number;
  discounts: number;
}

export interface DashboardTrendPoint {
  period: string;
  sales: number;
  profit: number;
  expenses: number;
  netProfit: number;
}

export interface Dashboard {
  from: string;
  to: string;
  days: number;
  bucket: DashboardBucket;
  money: DashboardMoney;
  previous: (DashboardMoney & { from: string; to: string }) | null;
  tithe: { rate: number; due: number; paid: number; left: number; paidAhead: number } | null;
  trend: DashboardTrendPoint[];
  expensesByType: { typeId: string; name: string; total: number }[];
  salesByChannel: { channelId: string; name: string; count: number; sales: number; profit: number }[];
  topProducts: { variationId: string; productName: string; variationName: string; units: number; sales: number; profit: number }[];
  products: { total: number; draft: number; private: number; live: number; inactive: number; variations: number };
  stock: { units: number; costValue: number; sellValue: number; low: number; out: number; expiring: number; expiring6m: number; expired: number };
  customersOwe: { amount: number; sales: number };
  suppliersOwed: { amount: number; overdue: number };
  /** What we owe the people who lent us money */
  lendersOwed: { amount: number; lenders: number };
}
