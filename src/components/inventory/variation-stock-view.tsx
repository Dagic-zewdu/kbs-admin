"use client";

import clsx from "clsx";
import { ArrowDownUp, ClipboardList, Loader2, Pencil, Minus, Percent, Plus, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AddToOrderDialog } from "@/components/orders/add-to-order-dialog";
import { useState } from "react";
import { VariationBarcodes } from "@/components/barcode/variation-barcodes";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { getErrorMessage } from "@/lib/api-error";
import { formatDay, formatPrice } from "@/lib/labels";
import { customerPrice } from "@/lib/pricing";
import { useGetSettingsQuery } from "@/store/api/settings.api";
import { useGetVariationStockQuery } from "@/store/api/inventory.api";
import type { Batch } from "@/types/inventory";
import { ProductDiscountDialog } from "@/components/discounts/product-discount-dialog";
import { ExpiryBadge } from "./expiry-badge";
import { LowStockAlert } from "./low-stock-alert";
import { PrintLabelsDialog } from "./print-labels-dialog";
import { StockHistory } from "./stock-history";
import { AdjustDialog, DecreaseDialog, EditBatchDialog, IncreaseDialog } from "./stock-dialogs";
import { PayDialog } from "@/components/suppliers/pay-dialog";
import { PaymentBadge } from "@/components/suppliers/payment-badge";
import { usePayDeliveryMutation } from "@/store/api/suppliers.api";


type OpenDialog = { type: "receive" | "reduce" | "labels" | "order" | "discount" } | { type: "edit" | "adjust" | "pay"; batch: Batch } | null;

/** One variation: its batches and what happened to its stock */
export function VariationStockView({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading, error } = useGetVariationStockQuery(id);
  const settings = useGetSettingsQuery().data?.data;
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState("");
  const [payDelivery, payState] = usePayDeliveryMutation();

  if (isLoading) return <Loader2 className="mx-auto mt-16 size-6 animate-spin text-brand-600" aria-label="Loading" />;
  if (!data) return <p className="py-16 text-center text-sm text-red-600">{getErrorMessage(error) || "Not found"}</p>;
  const { variation, product, stock, discount, batches, expiryRequired } = data.data;

  const title = variation.name ? `${product.name} · ${variation.name}` : product.name;
  const close = () => setDialog(null);
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title={title}
        backHref="/inventory"
        actions={
          <>
            <Button type="button" variant="secondary" onClick={() => setDialog({ type: "labels" })}>
              <Printer className="size-4" aria-hidden /> Print labels
            </Button>
            <Button type="button" variant="secondary" onClick={() => setDialog({ type: "order" })}>
              <ClipboardList className="size-4" aria-hidden /> Add to order
            </Button>
            <Button type="button" variant="secondary" onClick={() => setDialog({ type: "discount" })} disabled={stock.onHand === 0}>
              <Percent className="size-4" aria-hidden /> Discount
            </Button>
            <Button type="button" variant="secondary" onClick={() => setDialog({ type: "reduce" })} disabled={stock.onHand + stock.expired === 0}>
              <Minus className="size-4" aria-hidden /> Decrease
            </Button>
            <Button type="button" onClick={() => setDialog({ type: "receive" })}>
              <Plus className="size-4" aria-hidden /> Increase
            </Button>
          </>
        }
      />
      {notice && <Alert type="success">{notice}</Alert>}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "In stock", value: String(stock.onHand), alert: stock.onHand === 0 },
          { label: "Next expiry", value: formatDay(stock.nextExpiry), badge: <ExpiryBadge date={stock.nextExpiry} className="mt-1" /> },
          { label: "Expired", value: String(stock.expired), alert: stock.expired > 0 },
          { label: "Selling price", value: formatPrice(variation.price) },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-xs text-gray-500">{item.label}</dt>
            <dd className={clsx("mt-1 text-lg font-semibold", item.alert ? "text-red-700" : "text-gray-900")}>{item.value}</dd>
            {item.badge}
          </div>
        ))}
      </dl>
      <p className="break-words text-sm text-gray-600">
        SKU {variation.sku} ·{" "}
        <Link href={`/products/${product.id}`} className="font-medium text-brand-700 hover:underline">
          Open product
        </Link>
      </p>

      {discount && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4 text-sm">
          <p className="min-w-0 text-gray-800">
            <strong className="font-semibold text-gray-900">
              {discount.left} of {stock.onHand} on discount at {formatPrice(discount.price)}
            </strong>{" "}
            ({discount.type === "percent" ? `${discount.value}%` : formatPrice(discount.value)} off){discount.reason && ` · ${discount.reason}`}
          </p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setDialog({ type: "discount" })} className="min-h-9 font-medium text-brand-700 hover:underline">
              Change
            </button>
            <Link href="/discounts" className="inline-flex min-h-9 items-center font-medium text-brand-700 hover:underline">
              All discounts
            </Link>
          </div>
        </section>
      )}

      <LowStockAlert variationId={id} level={variation.lowStockLevel} onHand={stock.onHand} />

      <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="text-base font-semibold text-gray-900">Barcodes</h2>
        <VariationBarcodes variationId={id} barcodes={variation.barcodes} />
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <h2 className="px-4 pt-4 text-base font-semibold text-gray-900">Batches</h2>
        {batches.length === 0 && <p className="px-4 py-6 text-sm text-gray-500">No stock was received yet.</p>}
        <ul className="mt-2 divide-y divide-gray-100">
          {batches.map((batch) => (
            <li key={batch.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-gray-900">
                  {batch.expiryDate ? `Expires ${formatDay(batch.expiryDate)}` : "Doesn't expire"}
                  {batch.quantityOnHand > 0 && <ExpiryBadge date={batch.expiryDate} className="ml-2" />}
                </p>
                <p className="break-words text-xs text-gray-500">
                  {[
                    batch.barcode,
                    batch.batchNumber && `Batch ${batch.batchNumber}`,
                    `received ${formatDay(batch.receivedDate)}`,
                    batch.unitCost !== null && `cost ${formatPrice(batch.unitCost)}`,
                    batch.unitPrice !== null && `selling ${formatPrice(batch.unitPrice)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600">
                  {batch.supplier ? (
                    <Link href={`/suppliers/${batch.supplier.id}`} className="font-medium text-brand-700 hover:underline">
                      From {batch.supplier.name}
                    </Link>
                  ) : (
                    <span className="text-gray-400">Supplier not recorded</span>
                  )}
                  {batch.payment && <PaymentBadge payment={batch.payment} />}
                  {batch.payment && batch.payment.left > 0 && (
                    <button type="button" onClick={() => setDialog({ type: "pay", batch })} className="min-h-7 font-medium text-brand-700 hover:underline">
                      Pay
                    </button>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span className="mr-2 whitespace-nowrap text-gray-900">
                  <strong className="font-semibold">{batch.quantityOnHand}</strong> of {batch.quantityReceived}
                </span>
                <IconButton icon={ArrowDownUp} label="Change stock of this batch" onClick={() => setDialog({ type: "adjust", batch })} />
                <IconButton icon={Pencil} label="Edit this stock entry" onClick={() => setDialog({ type: "edit", batch })} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <StockHistory variationId={id} />

      {dialog?.type === "receive" && (
        <IncreaseDialog
          variationId={id}
          expiryRequired={expiryRequired}
          now={{ cost: String(variation.costPrice ?? ""), price: String(variation.price ?? ""), oldPrice: String(variation.compareAtPrice ?? "") }}
          onHand={stock.onHand}
          onClose={close}
          onDone={done}
        />
      )}
      {dialog?.type === "labels" && (
        <PrintLabelsDialog
          items={[
            {
              id: variation.id,
              product: product.name,
              variation: variation.name,
              barcode: variation.barcode,
              sku: variation.sku,
              price: settings ? customerPrice(variation.price, settings) : null,
              suggested: stock.onHand,
            },
          ]}
          onClose={close}
        />
      )}
      {dialog?.type === "order" && (
        <AddToOrderDialog
          candidates={[
            {
              key: id,
              name: title,
              photoUrl: product.photoUrl ?? null,
              isNew: false,
              url: null,
              quantity: 1,
              variationId: id,
              price: variation.costPrice,
              hint: [`${stock.onHand} in stock`, variation.costPrice ? `last cost ${formatPrice(variation.costPrice)}` : null].filter(Boolean).join(" · "),
            },
          ]}
          onClose={close}
          onDone={(orderId) => {
            close();
            router.push(`/orders/${orderId}`);
          }}
        />
      )}
      {dialog?.type === "discount" && <ProductDiscountDialog variationId={id} onClose={close} onDone={done} />}
      {dialog?.type === "reduce" && <DecreaseDialog variationId={id} onHand={stock.onHand} expired={stock.expired} onClose={close} onDone={done} />}
      {dialog?.type === "edit" && <EditBatchDialog batch={dialog.batch} expiryRequired={expiryRequired} barcodes={variation.barcodes.map((item) => item.barcode)} onClose={close} onDone={done} />}
      {dialog?.type === "adjust" && <AdjustDialog batch={dialog.batch} onClose={close} onDone={done} />}
      {dialog?.type === "pay" && dialog.batch.payment && (
        <PayDialog
          title={`Pay ${dialog.batch.supplier?.name ?? "the supplier"}`}
          owed={dialog.batch.payment.left}
          hint={`For the ${dialog.batch.quantityReceived} units received ${formatDay(dialog.batch.receivedDate)}.`}
          isLoading={payState.isLoading}
          error={payState.error}
          onClose={() => {
            payState.reset();
            close();
          }}
          onPay={async (payment) => {
            const result = await payDelivery({ batchId: dialog.batch.id, ...payment });
            if (result.data) done(`${formatPrice(payment.amount)} paid to ${dialog.batch.supplier?.name ?? "the supplier"}.`);
          }}
        />
      )}
    </div>
  );
}
