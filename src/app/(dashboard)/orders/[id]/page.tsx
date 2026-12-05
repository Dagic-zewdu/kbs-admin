import type { Metadata } from "next";
import { OrderView } from "@/components/orders/order-view";

export const metadata: Metadata = { title: "Supplier order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderView id={id} />;
}
