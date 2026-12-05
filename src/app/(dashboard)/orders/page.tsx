import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersView } from "@/components/orders/orders-view";

export const metadata: Metadata = { title: "Supplier orders" };

export default function OrdersPage() {
  // The page number is in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <OrdersView />
    </Suspense>
  );
}
