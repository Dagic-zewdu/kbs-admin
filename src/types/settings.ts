/** Settings of the signed-in admin's company */
export interface CompanySettings {
  /** VAT is added on top of selling prices */
  vatEnabled: boolean;
  /** Percent */
  vatRate: number;
  /** Print the receipt by itself when a sale is completed. Off by default */
  receiptAutoPrint: boolean;
  receiptPaper: "80mm" | "a4";
  /** Give a tithe (Asrat) of each day's sales profit */
  titheEnabled: boolean;
  /** Percent of the day's sales profit */
  titheRate: number;
  /** Days before it owe no tithe */
  titheStartDate: string | null;
  /** New products alert when units in stock are at or under this (0 = no alert) */
  defaultLowStockLevel: number;
  /** New supplier orders get the hostess price */
  hostessEnabled: boolean;
  /** ETB per unit for new supplier orders */
  hostessPrice: number;
  /** Reports: percent of the net profit to pay the loans with */
  loanPaymentPercent: number;
}

/** Settings change. applyLowStockToAll also sets every product's alert to defaultLowStockLevel */
export type UpdateSettings = Partial<CompanySettings> & { applyLowStockToAll?: boolean };
