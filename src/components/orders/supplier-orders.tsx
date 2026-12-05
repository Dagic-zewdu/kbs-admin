"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { formatDateTime } from "@/lib/labels";
import { useListOrdersQuery } from "@/store/api/orders.api";
import { formatMoney } from "./money";
import { OrderStatusBadge } from "./status-badge";
import { ProfitText } from "./supplier-price";

/** On a supplier's page: their supplier orders, what we pay, and how much they profit from us */
export function SupplierOrders({ supplierId }: { supplierId: string }) {
  const { data } = useListOrdersQuery({ page: 1, limit: 5, status: "all", supplierId });
  const result = data?.data;
  if (!result || result.total === 0) return null;
  const { totals } = result;
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <ClipboardList className="size-4 text-gray-400" aria-hidden /> Supplier orders
        </h2>
        <span className="text-xs text-gray-500">Cancelled orders not counted</span>
      </div>
      <dl className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-3">
        <div>
          <dt className="text-xs text-gray-500">Orders</dt>
          <dd className="mt-1 text-lg font-semibold text-gray-900">{result.total}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">We pay</dt>
          <dd className="mt-1 text-lg font-semibold text-gray-900 tabular-nums">{formatMoney(totals.total)}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Supplier profit</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">
            <ProfitText value={totals.supplierProfit} />
          </dd>
          <dd className="text-xs text-gray-500">
            {totals.supplierPriced ? `From ${totals.supplierPriced} ${totals.supplierPriced === 1 ? "product" : "products"} with a supplier price` : "No supplier prices yet"}
          </dd>
        </div>
      </dl>
      <ul className="divide-y divide-gray-100 border-t border-gray-100">
        {result.items.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm hover:bg-brand-50/30">
              <span className="font-medium text-gray-900">
                {order.code}
                {order.name ? ` · ${order.name}` : ""}
              </span>
              <OrderStatusBadge status={order.status} />
              <span className="text-xs text-gray-500">{formatDateTime(order.orderedAt ?? order.createdAt)}</span>
              <span className="ml-auto text-right tabular-nums">
                <span className="font-semibold text-gray-900">{formatMoney(order.totals.total)}</span>
                {order.totals.supplierPriced > 0 && (
                  <span className="block text-xs">
                    profit <ProfitText value={order.totals.supplierProfit} />
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
