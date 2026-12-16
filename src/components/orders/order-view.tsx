"use client";

import clsx from "clsx";
import { Ban, CheckCircle2, CircleDashed, ExternalLink, FileUp, Heart, Link2, Loader2, Minus, Package, PackagePlus, Pencil, Plus, RotateCcw, Send, Sparkles, Tag, Trash2, Truck, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IncreaseDialog } from "@/components/inventory/stock-dialogs";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { getErrorMessage } from "@/lib/api-error";
import { formatDate, formatDateTime } from "@/lib/labels";
import { useGetVariationStockQuery } from "@/store/api/inventory.api";
import {
  useDeleteOrderMutation,
  useGetOrderQuery,
  useMarkArrivedMutation,
  useRemoveOrderLineMutation,
  useUpdateOrderLineMutation,
  useUpdateOrderMutation,
} from "@/store/api/orders.api";
import { useGetSupplierQuery } from "@/store/api/suppliers.api";
import type { Order, OrderLine } from "@/types/order";
import { ExportButtons } from "./export-buttons";
import { ImportDialog } from "./import-dialog";
import { AddLineDialog, EditLineDialog, LinkProductDialog } from "./line-dialogs";
import { formatMoney } from "./money";
import { OrderDialog } from "./order-dialog";
import { OrderStatusBadge } from "./status-badge";
import { ProfitText, SupplierPriceDialog } from "./supplier-price";

type OpenDialog =
  | { type: "add" | "import" | "edit-order" | "ordered" | "draft" | "cancel" | "reopen" | "delete" }
  | { type: "edit" | "remove" | "link" | "receive" | "supplier-price"; line: OrderLine }
  | null;

function LinePhoto({ line }: { line: OrderLine }) {
  if (line.photo?.url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={line.photo.url} alt="" className="size-14 shrink-0 rounded-lg border border-gray-200 object-cover" />;
  }
  return (
    <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
      {line.isNew ? <Sparkles className="size-5" aria-hidden /> : <Package className="size-5" aria-hidden />}
    </span>
  );
}

/** Add-to-stock for an order line: the stock dialog, with the order's quantity, price and supplier filled in */
function ReceiveLineDialog({ order, line, onClose, onDone }: { order: Order; line: OrderLine; onClose: () => void; onDone: (message: string) => void }) {
  const detail = useGetVariationStockQuery(line.variation!.id).data?.data;
  const supplier = useGetSupplierQuery(order.supplier?.id ?? "", { skip: !order.supplier });
  if (!detail || (order.supplier && supplier.isLoading)) return null;
  const { variation, expiryRequired, stock } = detail;
  const remaining = Math.max(line.quantity - line.receivedQuantity, 1);
  return (
    <IncreaseDialog
      variationId={line.variation!.id}
      expiryRequired={expiryRequired}
      // The cost is what was paid on this order, in ETB
      now={{ cost: String(line.unitCostEtb), price: String(variation.price ?? ""), oldPrice: String(variation.compareAtPrice ?? "") }}
      onHand={stock.onHand}
      onClose={onClose}
      forOrder={{ orderId: order.id, lineId: line.id, quantity: String(remaining), supplier: supplier.data?.data ?? null, onReceived: onDone }}
    />
  );
}

/** One supplier order: its products with prices, totals, export, and adding what arrived to stock */
export function OrderView({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading, error } = useGetOrderQuery(id);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState("");
  const [exportError, setExportError] = useState("");
  const [updateOrder, orderState] = useUpdateOrderMutation();
  const [deleteOrder, deleteState] = useDeleteOrderMutation();
  const [removeLine, removeState] = useRemoveOrderLineMutation();
  const [updateLine, lineState] = useUpdateOrderLineMutation();
  const [markArrived, arrivedState] = useMarkArrivedMutation();
  const [chosen, setChosen] = useState<Set<string>>(new Set());

  if (isLoading) return <Loader2 className="mx-auto mt-16 size-6 animate-spin text-brand-600" aria-label="Loading" />;
  if (!data) return <p className="py-16 text-center text-sm text-red-600">{getErrorMessage(error) || "Not found"}</p>;
  const order = data.data;
  const canEdit = order.status !== "cancelled" && order.status !== "received";
  const canTick = order.status !== "cancelled" && order.lines.length > 0;
  const chosenIds = order.lines.filter((line) => chosen.has(line.id)).map((line) => line.id);
  const isAllChosen = chosenIds.length === order.lines.length;
  const choose = (lineId: string, isChosen: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (isChosen) next.add(lineId);
      else next.delete(lineId);
      return next;
    });
  const tick = async (arrived: boolean) => {
    const result = await markArrived({ orderId: id, lineIds: chosenIds, arrived });
    if (!result.data) return;
    setChosen(new Set());
    const next = result.data.data;
    const count = chosenIds.length === 1 ? "1 product" : `${chosenIds.length} products`;
    setNotice(
      arrived
        ? next.status === "received"
          ? `${count} marked as arrived.`
          : `${count} marked as arrived. Add them to stock, or register the new ones.`
        : `${count} marked as not arrived yet.`,
    );
  };
  const changeQuantity = async (line: OrderLine, quantity: number) => {
    const result = await updateLine({ orderId: id, lineId: line.id, quantity });
    if (result.data) setNotice("");
  };
  const nothingArrived = order.receivedUnits === 0 && order.lines.every((line) => line.receivedQuantity === 0);
  const close = () => setDialog(null);
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
  };
  const setStatus = async (status: "draft" | "ordered" | "cancelled", message: string) => {
    const result = await updateOrder({ id, status });
    if (result.data) done(message);
  };
  const title = `${order.code}${order.name ? ` · ${order.name}` : ""}`;

  return (
    <div className={clsx("space-y-5 sm:space-y-6", chosenIds.length && "pb-20")}>
      <PageHeader
        title={title}
        backHref="/orders"
        actions={
          <>
            <ExportButtons orderId={id} fileName={title} onError={setExportError} />
            {order.status !== "cancelled" && (
              <Button type="button" variant="secondary" onClick={() => setDialog({ type: "import" })} title="The file the supplier filled in">
                <FileUp className="size-4" aria-hidden /> Import
              </Button>
            )}
            {order.status !== "cancelled" && (
              <Button type="button" variant="secondary" onClick={() => setDialog({ type: "edit-order" })}>
                <Pencil className="size-4" aria-hidden /> Edit
              </Button>
            )}
            {canEdit && (
              <Button type="button" onClick={() => setDialog({ type: "add" })}>
                <Plus className="size-4" aria-hidden /> Add product
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600">
        <OrderStatusBadge status={order.status} />
        <span className="inline-flex items-center gap-1">
          <Truck className="size-4 text-gray-400" aria-hidden />
          {order.supplier ? (
            <Link href={`/suppliers/${order.supplier.id}`} className="font-medium text-gray-900 hover:text-brand-700 hover:underline">
              {order.supplier.name}
            </Link>
          ) : (
            "No supplier chosen"
          )}
        </span>
        {order.note && <span className="break-words">· {order.note}</span>}
        <span className="text-gray-500">
          · created {formatDateTime(order.createdAt)}
          {order.by && ` by ${order.by}`}
          {order.orderedAt && ` · ordered ${formatDateTime(order.orderedAt)}`}
        </span>
      </div>

      {/* Totals at the top */}
      <dl className={clsx("grid gap-3 sm:grid-cols-3", order.totals.supplierPriced > 0 && "lg:grid-cols-4")}>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-sm text-gray-500">Total</dt>
          <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{formatMoney(order.totals.total)}</dd>
          {order.totals.hostess > 0 && (
            <dd className="mt-0.5 text-xs text-gray-500">
              Products {formatMoney(order.totals.etb)} + hostess {formatMoney(order.totals.hostess)}
              {order.hostessPrice ? ` (${formatMoney(order.hostessPrice)} a unit)` : ""}
            </dd>
          )}
          {order.totals.usd > 0 && <dd className="mt-0.5 text-xs text-gray-500">{formatMoney(order.totals.usd, "USD")} of it priced in dollars</dd>}
          {order.totals.supplierPriced > 0 && (
            <dd className="mt-0.5 text-xs text-gray-500">
              Supplier prices used for {order.totals.supplierPriced} of {order.lineCount}
            </dd>
          )}
        </div>
        {order.totals.supplierPriced > 0 && (
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-sm text-gray-500">Supplier profit</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              <ProfitText value={order.totals.supplierProfit} />
            </dd>
            <dd className="mt-0.5 text-xs text-gray-500">Their price − our price, where both are known</dd>
          </div>
        )}
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-sm text-gray-500">Products</dt>
          <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{order.lineCount}</dd>
          <dd className="mt-0.5 text-xs text-gray-500">{order.units} units</dd>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <dt className="text-sm text-gray-500">Arrived</dt>
          <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">
            {order.arrivedLines} <span className="text-base font-normal text-gray-500">of {order.lineCount} products</span>
          </dd>
          <dd className="mt-0.5 text-xs text-gray-500">
            {order.receivedUnits} of {order.units} units added to stock
          </dd>
        </div>
      </dl>

      {order.status === "draft" && order.lineCount > 0 && (
        <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          Still a draft. When you send it to the supplier, mark it as ordered.{" "}
          <button type="button" onClick={() => setDialog({ type: "ordered" })} className="font-semibold underline">
            Mark as ordered
          </button>
        </p>
      )}
      {order.status === "cancelled" && <Alert>This order is cancelled. Reopen it to change it.</Alert>}
      {order.status === "received" && (
        <p className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Completed: every product arrived. You can still add them to stock or register the new ones.</span>
        </p>
      )}
      {canTick && order.status !== "received" && order.status !== "draft" && (
        <p className="text-sm text-gray-600">Products can arrive on different days. Tick the ones that arrived and mark them as arrived.</p>
      )}
      {notice && <Alert type="success">{notice}</Alert>}
      {(exportError || orderState.error || lineState.error || arrivedState.error) && (
        <Alert>{exportError || getErrorMessage(orderState.error || lineState.error || arrivedState.error)}</Alert>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {order.lines.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Package className="mx-auto size-8 text-gray-300" aria-hidden />
            <p className="mt-2 text-sm text-gray-600">No products yet. Add them here, or from a wishlist or the inventory.</p>
            {canEdit && (
              <Button type="button" className="mt-4" onClick={() => setDialog({ type: "add" })}>
                <Plus className="size-4" aria-hidden /> Add product
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {canTick && (
              <li className="flex items-center gap-2 bg-gray-50 px-4 py-1.5 text-sm text-gray-600">
                <label className="flex cursor-pointer items-center gap-3">
                  <span className="flex size-6 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={isAllChosen}
                      onChange={(event) => setChosen(event.target.checked ? new Set(order.lines.map((line) => line.id)) : new Set())}
                      className="size-4.5 cursor-pointer accent-brand-600"
                    />
                  </span>
                  Choose all
                </label>
              </li>
            )}
            {order.lines.map((line) => {
              const isAllIn = line.receivedQuantity >= line.quantity;
              const min = Math.max(1, line.receivedQuantity);
              // The supplier's price stands in when we never typed ours
              const onlySupplierPrice = line.unitPrice === 0 && line.supplierPrice !== null;
              return (
                <li key={line.id} className={clsx("flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3", chosen.has(line.id) && "bg-brand-50/50")}>
                  <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
                    {canTick && (
                      <label className="flex size-6 shrink-0 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Choose ${line.name}`}
                          checked={chosen.has(line.id)}
                          onChange={(event) => choose(line.id, event.target.checked)}
                          className="size-4.5 cursor-pointer accent-brand-600"
                        />
                      </label>
                    )}
                    <LinePhoto line={line} />
                    <div className="min-w-0">
                      <p className="font-medium break-words text-gray-900">
                        {line.variation ? (
                          <Link href={`/inventory/${line.variation.id}`} className="hover:text-brand-700 hover:underline">
                            {line.name}
                          </Link>
                        ) : (
                          line.name
                        )}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                        <span title="Order product ID">{line.code}</span>
                        {line.isNew ? (
                          <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">New product</span>
                        ) : (
                          <span>{line.onHand ? `${line.onHand} in stock` : "Out of stock"}</span>
                        )}
                        {line.url && (
                          <a href={line.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                            Link <ExternalLink className="size-3" aria-hidden />
                          </a>
                        )}
                        {line.wishlists.map((wish) => (
                          <Link key={wish.id} href={`/wishlists/${wish.wishlistId}`} className="inline-flex items-center gap-1 hover:text-brand-700 hover:underline">
                            <Heart className="size-3" aria-hidden /> {wish.wishlistName} ({wish.asked} asked)
                          </Link>
                        ))}
                        {line.note && <span className="break-words">{line.note}</span>}
                      </p>
                    </div>
                  </div>
                  {canEdit ? (
                    <div className="flex items-center gap-1" role="group" aria-label={`Quantity of ${line.name}`}>
                      <IconButton icon={Minus} label={`One less ${line.name}`} disabled={line.quantity <= min || lineState.isLoading} onClick={() => changeQuantity(line, line.quantity - 1)} />
                      <span className="w-10 text-center text-sm font-semibold text-gray-900 tabular-nums">{line.quantity}</span>
                      <IconButton icon={Plus} label={`One more ${line.name}`} disabled={lineState.isLoading} onClick={() => changeQuantity(line, line.quantity + 1)} />
                    </div>
                  ) : null}
                  <div className="text-right text-sm tabular-nums">
                    <p className="text-gray-600">
                      {line.unitPrice > 0 ? (
                        `${line.quantity} × ${formatMoney(line.unitPrice, line.currency)}`
                      ) : line.supplierPrice !== null ? (
                        `${line.quantity} × ${formatMoney(line.supplierPrice, line.currency)}`
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">No price yet</span>
                      )}
                    </p>
                    <p className="font-semibold text-gray-900">{formatMoney(onlySupplierPrice ? line.quantity * (line.supplierPrice ?? 0) : line.total, line.currency)}</p>
                    {line.currency === "USD" && (
                      <p className="text-xs text-gray-500">
                        = {formatMoney(onlySupplierPrice ? line.quantity * (line.supplierPrice ?? 0) * (line.rate ?? 1) : line.totalEtb)} · {line.rateName ?? "typed rate"} {line.rate}
                      </p>
                    )}
                    {line.supplierPrice !== null && (
                      <p className="text-xs text-gray-600">{onlySupplierPrice ? "Supplier's price" : `Supplier: ${formatMoney(line.supplierPrice, line.currency)} each`}</p>
                    )}
                    {line.totalSupplierProfitEtb !== null && (
                      <p className="text-xs text-gray-600">
                        Profit <ProfitText value={line.totalSupplierProfitEtb} />
                      </p>
                    )}
                    {line.hostessPrice > 0 ? (
                      <p className="text-xs text-gray-500">
                        {line.ownHostessPrice !== null ? `Own hostess ${formatMoney(line.hostessPrice)}` : `Hostess ${formatMoney(line.hostessPrice)}`} · with it{" "}
                        {formatMoney(line.unitCostEtb)} each · {formatMoney(line.totalCostEtb)}
                      </p>
                    ) : null}
                  </div>
                  <div className="min-w-28 space-y-0.5 text-center text-xs">
                    {line.isArrived ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="size-3.5" aria-hidden /> Arrived{line.arrivedAt ? ` ${formatDate(line.arrivedAt)}` : ""}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-gray-500">
                        <CircleDashed className="size-3.5" aria-hidden /> Not arrived
                      </span>
                    )}
                    {!line.isNew && (
                      <p className={clsx(isAllIn ? "text-emerald-700" : line.receivedQuantity ? "text-amber-700" : "text-gray-500")}>
                        {line.receivedQuantity} of {line.quantity} in stock
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {order.status !== "cancelled" && !line.isNew && !isAllIn && (
                      <Button type="button" variant="secondary" onClick={() => setDialog({ type: "receive", line })}>
                        <PackagePlus className="size-4" aria-hidden /> Add to stock
                      </Button>
                    )}
                    {order.status !== "cancelled" && line.isNew && (
                      <>
                        <Link
                          href={`/products/new?name=${encodeURIComponent(line.typedName ?? line.name)}`}
                          target="_blank"
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 hover:border-brand-300"
                        >
                          <Plus className="size-4" aria-hidden /> Register
                        </Link>
                        <IconButton icon={Link2} label={`Pick the registered product for ${line.name}`} onClick={() => setDialog({ type: "link", line })} />
                      </>
                    )}
                    {order.status !== "cancelled" && (
                      <IconButton
                        icon={Tag}
                        label={line.supplierPrice === null ? `Enter the supplier price of ${line.name}` : `Change the supplier price of ${line.name}`}
                        onClick={() => setDialog({ type: "supplier-price", line })}
                      />
                    )}
                    {canEdit && (
                      <>
                        <IconButton icon={Pencil} label={`Edit ${line.name}`} onClick={() => setDialog({ type: "edit", line })} />
                        {line.receivedQuantity === 0 && <IconButton icon={Trash2} label={`Remove ${line.name}`} onClick={() => setDialog({ type: "remove", line })} />}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        {order.status === "draft" && order.lineCount > 0 && (
          <Button type="button" onClick={() => setDialog({ type: "ordered" })}>
            <Send className="size-4" aria-hidden /> Mark as ordered
          </Button>
        )}
        {order.status === "ordered" && nothingArrived && (
          <Button type="button" variant="ghost" onClick={() => setDialog({ type: "draft" })}>
            <Undo2 className="size-4" aria-hidden /> Back to draft
          </Button>
        )}
        {order.status === "cancelled" && (
          <Button type="button" variant="secondary" onClick={() => setDialog({ type: "reopen" })}>
            <RotateCcw className="size-4" aria-hidden /> Reopen
          </Button>
        )}
        {nothingArrived && order.status !== "cancelled" && order.status !== "received" && (
          <Button type="button" variant="ghost" className="text-red-700" onClick={() => setDialog({ type: "cancel" })}>
            <Ban className="size-4" aria-hidden /> Cancel order
          </Button>
        )}
        {nothingArrived && (
          <Button type="button" variant="ghost" className="text-red-700" onClick={() => setDialog({ type: "delete" })}>
            <Trash2 className="size-4" aria-hidden /> Delete order
          </Button>
        )}
      </div>

      {chosenIds.length > 0 && (
        // Above the phone's bottom menu
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4 lg:bottom-6 lg:pl-64">
          <div role="region" aria-label="Chosen products" className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-gray-900 py-2 pr-2 pl-4 text-sm text-white shadow-xl">
            <span className="whitespace-nowrap">
              <strong className="font-semibold">{chosenIds.length}</strong> chosen
            </span>
            <Button type="button" className="ml-2" disabled={arrivedState.isLoading} onClick={() => tick(true)}>
              <CheckCircle2 className="size-4" aria-hidden /> Mark as arrived
            </Button>
            <Button type="button" variant="secondary" disabled={arrivedState.isLoading} onClick={() => tick(false)}>
              Not arrived
            </Button>
            <button type="button" onClick={() => setChosen(new Set())} aria-label="Clear the choice" className="flex size-10 items-center justify-center rounded-lg hover:bg-white/10">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
      {dialog?.type === "import" && <ImportDialog orderId={id} onClose={close} onDone={done} />}
      {dialog?.type === "add" && <AddLineDialog orderId={id} orderHostess={order.hostessPrice} onClose={close} onDone={done} />}
      {dialog?.type === "edit" && <EditLineDialog orderId={id} orderHostess={order.hostessPrice} line={dialog.line} onClose={close} onDone={done} />}
      {dialog?.type === "supplier-price" && <SupplierPriceDialog orderId={id} line={dialog.line} onClose={close} onDone={done} />}
      {dialog?.type === "link" && <LinkProductDialog orderId={id} line={dialog.line} onClose={close} onDone={done} />}
      {dialog?.type === "receive" && <ReceiveLineDialog order={order} line={dialog.line} onClose={close} onDone={done} />}
      {dialog?.type === "edit-order" && <OrderDialog order={order} onClose={close} onDone={(_id, message) => done(message)} />}
      <ConfirmDialog
        open={dialog?.type === "remove"}
        title={dialog?.type === "remove" ? `Remove ${dialog.line.name}?` : ""}
        description="It comes off this order. If it came from a wishlist, it shows as not ordered there again."
        confirmLabel="Remove"
        tone="danger"
        isLoading={removeState.isLoading}
        error={getErrorMessage(removeState.error) || undefined}
        onConfirm={async () => {
          if (dialog?.type !== "remove") return;
          const result = await removeLine({ orderId: id, lineId: dialog.line.id });
          if (result.data) done(`${dialog.line.name} removed.`);
        }}
        onCancel={() => (removeState.reset(), close())}
      />
      <ConfirmDialog
        open={dialog?.type === "ordered"}
        title="Mark as ordered?"
        description="Do this when the order is sent to the supplier. You can still add the goods to stock as they arrive."
        confirmLabel="Mark as ordered"
        isLoading={orderState.isLoading}
        onConfirm={() => setStatus("ordered", "Marked as ordered.")}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog?.type === "draft"}
        title="Back to draft?"
        description="It shows as not sent yet."
        confirmLabel="Back to draft"
        isLoading={orderState.isLoading}
        onConfirm={() => setStatus("draft", "Back to draft.")}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog?.type === "reopen"}
        title="Reopen this order?"
        description="It becomes a draft you can change again. Its wishlist products stay not ordered until you add them again."
        confirmLabel="Reopen"
        isLoading={orderState.isLoading}
        onConfirm={() => setStatus("draft", "Order reopened as a draft.")}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog?.type === "cancel"}
        title={`Cancel ${order.code}?`}
        description="It stays in the list as Cancelled and its wishlist products show as not ordered again."
        confirmLabel="Cancel order"
        tone="danger"
        isLoading={orderState.isLoading}
        onConfirm={() => setStatus("cancelled", "Order cancelled.")}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog?.type === "delete"}
        title={`Delete ${order.code}?`}
        description={`Its ${order.lineCount} ${order.lineCount === 1 ? "product is" : "products are"} deleted too, and wishlist products show as not ordered again. This can't be undone.`}
        confirmLabel="Delete"
        tone="danger"
        isLoading={deleteState.isLoading}
        error={getErrorMessage(deleteState.error) || undefined}
        onConfirm={async () => {
          const result = await deleteOrder(id);
          if (result.data) router.push(`/orders?deleted=${encodeURIComponent(order.code)}`);
        }}
        onCancel={close}
      />
    </div>
  );
}
