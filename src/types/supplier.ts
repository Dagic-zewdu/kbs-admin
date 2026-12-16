import type { MethodRef } from "./company-lists";
import type { PaymentAccount, PaymentAccountInput } from "./payment-account";

export type SupplierVisibility = "private" | "shared";
export type PaymentStatus = "paid" | "partial" | "unpaid";

export interface SupplierPhone {
  phone: string;
  label: string | null;
}

/** Our deliveries from it and what we paid. Private to our company. */
export interface SupplierMoney {
  deliveries: number;
  total: number;
  paid: number;
  owed: number;
  overdue: number;
  lastDelivery: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  phones: SupplierPhone[];
  accounts: PaymentAccount[];
  country: string;
  contactPerson: string | null;
  email: string | null;
  address: string | null;
  /** Only for the company that created it */
  notes: string | null;
  visibility: SupplierVisibility;
  isActive: boolean;
  /** company = shared by another company. platform = added by the platform: we use and pay it, only the platform changes it */
  createdBy: "us" | "company" | "platform";
  createdAt: string;
}

export type SupplierWithMoney = Supplier & { money: SupplierMoney };

/** What a delivery costs and what was paid */
export interface DeliveryMoney {
  total: number;
  paid: number;
  left: number;
  status: PaymentStatus;
  payByDate: string | null;
  isOverdue: boolean;
}

export interface SupplierDelivery extends DeliveryMoney {
  id: string;
  product: { id: string; name: string };
  variation: { id: string; name: string; sku: string };
  quantity: number;
  unitCost: number | null;
  receivedDate: string;
}

/** The sold units of one delivery, at the supplier's price, and what we still owe for them */
export interface SupplierSoldItem {
  /** The delivery the units came from */
  id: string;
  product: { id: string; name: string };
  variation: { id: string; name: string; sku: string };
  receivedDate: string;
  quantityReceived: number;
  quantitySold: number;
  unitCost: number | null;
  lastSoldAt: string;
  total: number;
  paid: number;
  left: number;
  status: PaymentStatus;
}

export interface PaySelectedInput {
  /** sold: only what is owed for the sold units of the deliveries */
  payFor: "deliveries" | "sold";
  deliveryIds: string[];
  /** What the user saw: when it changed meanwhile nothing is paid */
  expectedTotal: number;
  paidOn: string | null;
  methodId?: string;
  note: string | null;
}

export interface SupplierPayment {
  id: string;
  amount: number;
  paidOn: string;
  method: MethodRef;
  note: string | null;
  delivery: { id: string; productName: string | null; variationName: string | null; receivedDate: string | null };
  by: string | null;
  createdAt: string;
}

export interface SupplierInput {
  name: string;
  phones: SupplierPhone[];
  accounts: PaymentAccountInput[];
  country: string;
  contactPerson: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  visibility: SupplierVisibility;
}

export interface PaymentInput {
  amount: number;
  paidOn: string | null;
  /** Optional: left out = Cash */
  methodId?: string;
  note: string | null;
}

export type SupplierFilter = "all" | "owe" | "overdue" | "mine" | "shared" | "platform" | "inactive";

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  paid: "Paid",
  partial: "Partly paid",
  unpaid: "Not paid",
};
