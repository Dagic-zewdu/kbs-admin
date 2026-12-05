import clsx from "clsx";
import { orderStatusLabels, type OrderStatus } from "@/types/order";

const styles: Record<OrderStatus, string> = {
  draft: "bg-gray-100 text-gray-700 ring-gray-200",
  ordered: "bg-blue-50 text-blue-700 ring-blue-200",
  partly_received: "bg-amber-50 text-amber-800 ring-amber-200",
  received: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={clsx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset", styles[status])}>
      {orderStatusLabels[status]}
    </span>
  );
}
