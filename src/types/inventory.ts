import type { RunningDiscount } from "./discount";
import type { ProductStatus } from "./product";
import type { DeliveryMoney, PaymentStatus } from "./supplier";

export interface VariationStock {
  /** Units that can be sold (not expired) */
  onHand: number;
  expired: number;
  batches: number;
  nextExpiry: string | null;
}

export interface VariationBarcode {
  barcode: string;
  /** Printed on stickers */
  isMain: boolean;
  /** A delivery came with it, so it stays */
  isUsed: boolean;
}

/** What a scanned code is */
export interface ScannedItem {
  code: string;
  matchedBy: "barcode" | "sku";
  variation: { id: string; name: string; sku: string; barcode: string | null };
  product: { id: string; name: string; brand: string | null; status: ProductStatus; photoUrl: string | null };
  /** Before VAT */
  price: number | null;
  customerPrice: number | null;
  onHand: number;
  nextExpiry: string | null;
  canBeSold: boolean;
  problem: "STATUS" | "NO_PRICE" | "OUT_OF_STOCK" | null;
}

/** expiring: units expire within 3 months; expiring6m: within 6 months (the 3-month ones too) */
export type InventoryFilter = "all" | "low" | "out" | "expiring" | "expiring6m" | "expired";

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  price: number | null;
  /** The last cost price, ETB */
  costPrice: number | null;
  lowStockLevel: number;
  product: { id: string; name: string; status: ProductStatus; photoUrl?: string | null };
  stock: VariationStock;
  /** Some units are on discount */
  discount: RunningDiscount | null;
}

export interface Batch {
  id: string;
  /** It came with this one */
  barcode: string | null;
  batchNumber: string | null;
  manufacturingDate: string | null;
  expiryDate: string | null;
  isExpired: boolean;
  quantityReceived: number;
  quantityOnHand: number;
  unitCost: number | null;
  /** The selling price set with this delivery */
  unitPrice: number | null;
  /** null for stock added before suppliers existed */
  supplier: { id: string; name: string } | null;
  payment: DeliveryMoney | null;
  receivedDate: string;
}

/** History filter: damaged = every reason units were taken out */
export type MovementFilter = "all" | StockMovement["type"];

export interface StockMovement {
  id: string;
  type: "received" | "sold" | "damaged" | "returned" | "corrected";
  /** + in, − out */
  quantity: number;
  quantityAfter: number;
  /** Why units were taken out */
  reasonLabel: string | null;
  reason: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  by: string | null;
  createdAt: string;
}

export interface VariationStockDetail {
  variation: Omit<InventoryItem, "product" | "stock" | "discount"> & { barcodes: VariationBarcode[]; costPrice: number | null; compareAtPrice: number | null };
  product: InventoryItem["product"];
  expiryRequired: boolean;
  stock: VariationStock;
  discount: RunningDiscount | null;
  batches: Batch[];
  movements: StockMovement[];
}

export interface BatchDetails {
  batchNumber: string | null;
  expiryDate: string | null;
  manufacturingDate: string | null;
  /** Left out = the variation's prices */
  unitCost?: number | null;
  unitPrice?: number | null;
}

/** Who delivered it and what was paid now. Total = quantity × cost price. */
export interface DeliveryPayment {
  supplierId: string;
  paymentStatus: PaymentStatus;
  amountPaid: number | null;
  paymentMethodId: string | null;
  payByDate: string | null;
}

export type ReceiveBatch = BatchDetails & DeliveryPayment & { quantity: number };

/** A correction of a delivery: only what changes */
export type UpdateBatch = Partial<BatchDetails> &
  Partial<Omit<DeliveryPayment, "supplierId">> & { supplierId?: string; quantityReceived?: number; receivedDate?: string; barcode?: string };
export type ReceiveStock = ReceiveBatch & { barcode: string; addBarcode?: boolean };

/** Why units are taken out of stock */
export type ReduceReason = "damaged" | "lost" | "expired" | "tester" | "gift" | "supplier_return" | "wrong_count" | "other";
export interface ReduceStock {
  reasonCode: ReduceReason;
  quantity: number;
  reason: string;
}

export type AdjustBatch =
  | { type: "damaged"; reasonCode: ReduceReason; quantity: number; reason: string }
  | { type: "returned" | "corrected"; quantity: number; reason: string };
