export interface ReportPeriod {
  from: string;
  to: string;
  days: number;
}

export interface ReportMoney extends ReportPeriod {
  /** Paid sales of products, after discounts and returns, without VAT and delivery */
  revenue: number;
  cost: number;
  grossProfit: number;
  /** Our delivery share and the fees we carried */
  delivery: number;
  /** Sales profit of paid sales */
  profit: number;
  profitWaiting: number;
  discounts: number;
  vat: number;
  paidSales: number;
  unpaidSales: number;
  unpaidAmount: number;
  businessExpenses: number;
  ownerExpenses: number;
  netProfit: number;
  tithe: { due: number; paid: number } | null;
  loanRepaid: number;
  /** Net profit − tithe − loans paid back */
  left: number;
  margin: number | null;
}

export interface HealthReport {
  current: ReportMoney;
  previous: ReportMoney;
  months: { month: string; revenue: number; profit: number; expenses: number; netProfit: number }[];
}

export interface ExpenseTypeReport {
  typeId: string;
  name: string;
  total: number;
  owner: number;
  previous: number;
  count: number;
  change: number | null;
  difference: number;
  shareOfProfit: number | null;
  shareOfExpenses: number | null;
  byMonth: number[];
}

export interface ExpensesReport {
  current: ReportPeriod;
  previous: ReportPeriod;
  salesProfit: number;
  total: number;
  previousTotal: number;
  change: number | null;
  shareOfProfit: number | null;
  months: string[];
  types: ExpenseTypeReport[];
}

export interface LoansReport {
  current: ReportPeriod;
  percent: number;
  owed: number;
  lendersOwed: number;
  netProfit: number;
  repaid: number;
  suggested: number;
  leftToSuggest: number;
  paidMoreThanProfit: boolean;
  recent: { from: string; to: string; averageNetProfit: number; perMonth: number; monthsToPayAll: number | null };
  lenders: { id: string; name: string; owed: number; borrowed: number; repaid: number; suggested: number }[];
}

export interface ProductReportRow {
  variationId: string;
  productId: string;
  productName: string;
  variationName: string | null;
  units: number;
  revenue: number;
  profit: number;
  stock: number;
  stockValue: number;
  lastSoldOn: string | null;
  perDay: number;
  daysOfStock: number | null;
  margin: number | null;
  daysSinceSold: number | null;
}

interface IdleSum {
  count: number;
  units: number;
  value: number;
}

export interface ProductsReport {
  current: ReportPeriod;
  sold: { count: number; units: number; revenue: number; profit: number };
  fast: ProductReportRow[];
  bestProfit: ProductReportRow[];
  losses: ProductReportRow[];
  runningOut: ProductReportRow[];
  idle: { summary: { all: IdleSum; d30: IdleSum; d60: IdleSum; d90: IdleSum; never: IdleSum }; items: ProductReportRow[] };
}

export interface SalesTotals extends ReportPeriod {
  count: number;
  total: number;
  profit: number;
  units: number;
  average: number;
  unitsPerSale: number;
  perDay: number;
  fromLive: number;
  liveTotal: number;
  delivered: number;
}

export interface SalesReport {
  current: ReportPeriod;
  previous: ReportPeriod;
  totals: SalesTotals;
  previousTotals: SalesTotals;
  channels: { channelId: string; name: string; kind: string; count: number; total: number; profit: number; fromLive: number; previous: number; change: number | null }[];
  weekdays: { day: string; count: number; total: number }[];
  hours: { hour: number; count: number; total: number }[];
  returns: { count: number; units: number; total: number; damagedUnits: number; damagedCost: number; byReason: { reason: string; count: number; total: number }[] };
  cancels: { count: number; value: number; deliveryLost: number; reasons: { reason: string; count: number }[] };
  discounts: { total: number; onProducts: number; agreed: number; sales: number; share: number | null };
}

export interface MoneyOwedReport {
  today: string;
  customers: {
    total: number;
    count: number;
    upTo7: number;
    upTo30: number;
    over30: number;
    oldest: { id: string; number: number; customerName: string | null; customerPhone: string | null; left: number; total: number; soldOn: string; days: number }[];
  };
  refunds: { total: number; count: number };
  suppliers: { owed: number; overdue: number; items: { id: string; name: string; owed: number; overdue: number; payBy: string | null }[] };
  lenders: { owed: number; items: { id: string; name: string; owed: number }[] };
  deliverers: { cashHeld: number; feesOwed: number; items: { id: string; name: string; cashHeld: number; feesOwed: number }[] };
  stock: { cost: number; sell: number; units: number };
  comingIn: number;
  goingOut: number;
  balance: number;
}

export interface SuppliersReport {
  current: ReportPeriod;
  totals: { receivedCost: number; paid: number; owed: number; overdue: number; revenue: number; profit: number };
  suppliers: {
    id: string;
    name: string;
    receivedUnits: number;
    receivedCost: number;
    paid: number;
    owed: number;
    overdue: number;
    soldUnits: number;
    revenue: number;
    profit: number;
    margin: number | null;
    allReceived: number;
    allSold: number;
    soldShare: number | null;
    stockUnits: number;
    stockValue: number;
  }[];
}

export interface GroupReport {
  id: string | null;
  name: string | null;
  parent: string | null;
  units: number;
  revenue: number;
  profit: number;
  previousRevenue: number;
  previousProfit: number;
  stockUnits: number;
  stockValue: number;
  margin: number | null;
  share: number | null;
  change: number | null;
}

export interface CategoriesReport {
  current: ReportPeriod;
  previous: ReportPeriod;
  categories: GroupReport[];
  brands: GroupReport[];
}
