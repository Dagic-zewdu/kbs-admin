export type DiscountKind = "amount" | "percent";

/** Some units of a variation are on discount now */
export interface RunningDiscount {
  id: string;
  type: DiscountKind;
  value: number;
  reason: string | null;
  /** Units that can be sold at the discount */
  left: number;
  /** ETB off one unit */
  amountOff: number;
  /** One unit after it, before VAT */
  price: number;
}

export interface ProductDiscount {
  id: string;
  /** sold_out: all its units were sold; ended: by hand */
  status: "running" | "sold_out" | "ended";
  product: { id: string; name: string; photoUrl: string | null };
  variation: { id: string; name: string; sku: string };
  type: DiscountKind;
  value: number;
  reason: string | null;
  /** With the sold ones */
  quantity: number;
  left: number;
  onHand: number;
  normalPrice: number | null;
  amountOff: number | null;
  price: number | null;
  cost: number | null;
  unitProfit: number | null;
  sold: { units: number; discount: number; sales: number; profit: number };
  by: string | null;
  createdAt: string;
  endedAt: string | null;
}

export interface ProductDiscountInput {
  /** Units still to sell at the discount */
  quantity: number;
  type: DiscountKind;
  value: number;
  reason: string | null;
}

/** A sale with a discount, without VAT and delivery, returned units taken off */
export interface DiscountSale {
  id: string;
  code: string;
  soldAt: string;
  customerName: string | null;
  items: { name: string; quantity: number }[];
  original: number;
  discount: number;
  /** Of it, from units on discount */
  productDiscount: number;
  /** Of it, given on a line or the whole sale */
  agreedDiscount: number;
  reasons: string[];
  soldFor: number;
  cost: number;
  profit: number;
}

export type DiscountStatusFilter = "running" | "finished" | "all";
