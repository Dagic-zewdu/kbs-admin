import type { ReceiveStock } from "./inventory";

/** ETB for 1 USD, kept in Settings */
export interface ExchangeRate {
  id: string;
  name: string;
  rate: number;
  /** Chosen first on orders priced in USD */
  isDefault: boolean;
  updatedAt: string;
}

/** draft = being prepared; ordered = sent; partly received / received follow the stock added; cancelled by hand */
export type OrderStatus = "draft" | "ordered" | "partly_received" | "received" | "cancelled";
export type OrderCurrency = "ETB" | "USD";

export interface OrderTotals {
  /** Everything in ETB */
  etb: number;
  /** Lines priced in USD, in USD */
  usd: number;
  /** Hostess price × units, ETB */
  hostess: number;
  /** etb + hostess */
  total: number;
  /** The goods at our prices, ETB */
  listed: number;
  /** Σ quantity × (supplier price − our price), ETB, over products with a supplier price */
  supplierProfit: number;
  /** Products with a supplier price */
  supplierPriced: number;
}

export interface OrderSummary {
  id: string;
  number: number;
  /** PO-000012 */
  code: string;
  name: string | null;
  supplier: { id: string; name: string } | null;
  note: string | null;
  /** ETB per unit paid to the person who brings the goods; null = off */
  hostessPrice: number | null;
  status: OrderStatus;
  orderedAt: string | null;
  lineCount: number;
  units: number;
  receivedUnits: number;
  /** Products ticked as arrived (or all added to stock) */
  arrivedLines: number;
  totals: OrderTotals;
  by: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderLine {
  id: string;
  /** Order product ID: PO-000012-003 */
  code: string;
  /** Not registered yet: register it before adding to stock */
  isNew: boolean;
  /** With the size or shade */
  name: string;
  /** New products: the name without the size or shade */
  typedName: string | null;
  /** New products: size or shade ("50 ml") */
  variantName: string | null;
  variation: { id: string; name: string | null; sku: string; product: { id: string; name: string; status: string } } | null;
  url: string | null;
  photo: { fileId: string; url: string | null; isOwn: boolean } | null;
  onHand: number | null;
  quantity: number;
  unitPrice: number;
  currency: OrderCurrency;
  rate: number | null;
  rateName: string | null;
  unitPriceEtb: number;
  total: number;
  totalEtb: number;
  /** ETB per unit used for this product: its own, else the order's, else 0 */
  hostessPrice: number;
  /** This product's own hostess price; null = uses the order's */
  ownHostessPrice: number | null;
  /** What the supplier charges for one unit, in currency; null = not known */
  supplierPrice: number | null;
  supplierPriceEtb: number | null;
  supplierTotal: number | null;
  /** Per unit, ETB: supplier price − our price */
  supplierProfitEtb: number | null;
  totalSupplierProfitEtb: number | null;
  /** (supplier price, else our price) in ETB + the order's hostess price: the stock cost */
  unitCostEtb: number;
  totalCostEtb: number;
  /** Units added to stock */
  receivedQuantity: number;
  arrivedAt: string | null;
  /** Ticked as arrived, or all of it added to stock */
  isArrived: boolean;
  note: string | null;
  wishlists: { id: string; asked: number; wishlistId: string; wishlistName: string }[];
}

export interface Order extends OrderSummary {
  lines: OrderLine[];
}

export interface OrderPage {
  items: OrderSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totals: OrderTotals;
}

/** A price as entered: ETB, or USD with the rate used */
export interface OrderPrice {
  unitPrice: number;
  supplierPrice?: number | null;
  /** This product's own hostess price, ETB per unit; null = the order's */
  hostessPrice?: number | null;
  currency: OrderCurrency;
  rate?: number | null;
  rateName?: string | null;
}

export interface OrderLineInput extends OrderPrice {
  variationId?: string;
  name?: string;
  variantName?: string | null;
  wishlistItemId?: string;
  url?: string | null;
  photoFileId?: string | null;
  quantity: number;
  note?: string | null;
}

export interface UpdateOrderLine extends Partial<OrderPrice> {
  quantity?: number;
  note?: string | null;
  name?: string;
  variantName?: string | null;
  url?: string | null;
  photoFileId?: string | null;
  variationId?: string;
}

export type ReceiveOrderLine = ReceiveStock;

/** What the supplier's file changes on the order */
export interface SupplierFileChanges {
  updates: {
    lineId: string;
    code: string;
    row: number;
    name: string;
    currency: OrderCurrency;
    supplierPrice: { from: number | null; to: number } | null;
    quantity: { from: number; to: number } | null;
  }[];
  additions: { row: number; name: string; category: string | null; url: string | null; quantity: number; supplierPrice: number | null; currency: OrderCurrency }[];
  unchanged: number;
  /** Rows that are skipped, and why */
  problems: { row: number; id: string | null; name: string | null; message: string }[];
}

export const orderStatusLabels: Record<OrderStatus, string> = {
  draft: "Draft",
  ordered: "Ordered",
  partly_received: "Partly arrived",
  received: "Completed",
  cancelled: "Cancelled",
};
