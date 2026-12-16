"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { DiscountProducts } from "./discount-products";
import { DiscountSales } from "./discount-sales";
import { ProductDiscountDialog } from "./product-discount-dialog";

/** Units of products on discount, and the sales that had a discount, with the profit left */
export function DiscountsView() {
  const tab = useSearchParams().get("tab") === "sales" ? "sales" : "products";
  /** null = closed; "" = choose the product */
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Discounts"
        description="What is sold cheaper, and the profit left after it."
        actions={
          <Button type="button" onClick={() => setEditing("")}>
            <Plus className="size-4" aria-hidden /> Put on discount
          </Button>
        }
      />
      <nav aria-label="Discounts" className="flex border-b border-gray-200">
        {(
          [
            ["products", "Discount products", "/discounts"],
            ["sales", "Discount sales", "/discounts?tab=sales"],
          ] as const
        ).map(([value, label, href]) => (
          <Link
            key={value}
            href={href}
            aria-current={tab === value ? "page" : undefined}
            className={clsx("-mb-px border-b-2 px-4 py-2.5 text-sm font-medium", tab === value ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500 hover:text-gray-800")}
          >
            {label}
          </Link>
        ))}
      </nav>
      {notice && <Alert type="success">{notice}</Alert>}
      {tab === "products" ? <DiscountProducts onEdit={setEditing} onNotice={setNotice} /> : <DiscountSales />}
      {editing !== null && (
        <ProductDiscountDialog
          variationId={editing || undefined}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null);
            setNotice(message);
          }}
        />
      )}
    </div>
  );
}

/** Numbers at the top of a tab */
export function Figures({ items }: { items: { label: string; value: string; hint?: string; isLoss?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-xs text-gray-500">{item.label}</dt>
          <dd className={clsx("mt-1 text-lg font-semibold tabular-nums", item.isLoss ? "text-red-700" : "text-gray-900")}>{item.value}</dd>
          {item.hint && <dd className="mt-0.5 text-xs text-gray-500">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
