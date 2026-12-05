import type { ReceiveStock } from "./inventory";

/** ETB for 1 USD, kept in Settings */
export interface ExchangeRate {
  id: string;
  name: string;
  rate: number;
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
}

export interface OrderSummary {
  id: string;
  number: number;
  /** PO-000012 */
  code: string;
  name: string | null;
  supplier: { id: string; name: string } | null;
  note: string | null;
  status: OrderStatus;
  orderedAt: string | null;
  lineCount: number;
  units: number;
  receivedUnits: number;
  totals: OrderTotals;
  by: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderLine {
  id: string;
  /** Not registered yet: register it before adding to stock */
  isNew: boolean;
  name: string;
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
  receivedQuantity: number;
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
  currency: OrderCurrency;
  rate?: number | null;
  rateName?: string | null;
}

export interface OrderLineInput extends OrderPrice {
  variationId?: string;
  name?: string;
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
  url?: string | null;
  photoFileId?: string | null;
  variationId?: string;
}

export type ReceiveOrderLine = ReceiveStock;

export const orderStatusLabels: Record<OrderStatus, string> = {
  draft: "Draft",
  ordered: "Ordered",
  partly_received: "Partly received",
  received: "Received",
  cancelled: "Cancelled",
};
