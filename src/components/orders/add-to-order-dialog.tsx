"use client";

import { Package, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { SupplierSelect } from "@/components/suppliers/supplier-select";
import { Combobox } from "@/components/ui/combobox";
import { getErrorMessage } from "@/lib/api-error";
import { wholeText } from "@/lib/numbers";
import { useAddOrderLinesMutation, useCreateOrderMutation, useListOrdersQuery } from "@/store/api/orders.api";
import { orderStatusLabels, type OrderLineInput } from "@/types/order";
import type { Supplier } from "@/types/supplier";
import { HostessField, toHostessPrice, useDefaultHostess, type HostessForm } from "./hostess-field";
import { formatMoney } from "./money";
import { CurrencyFields, emptyCurrency, etbOf, PriceInput, toOrderPrice, useRates, type CurrencyForm } from "./price-fields";

const NEW_ORDER = "new";

/** A product to put on an order, from a wishlist or the inventory */
export interface OrderCandidate {
  key: string;
  name: string;
  photoUrl: string | null;
  /** Not a registered product: a link can be added */
  isNew: boolean;
  url: string | null;
  /** Starting quantity (times asked, or 1) */
  quantity: number;
  variationId?: string;
  wishlistItemId?: string;
  /** "3 asked", "2 in stock" */
  hint?: string;
  /** Starting price in ETB (the last cost price, from the inventory) */
  price?: number | null;
}

interface Row {
  quantity: string;
  price: string;
  url: string;
  variant: string;
}

/** Put several products on a new or open supplier order, each with its quantity and price */
export function AddToOrderDialog({
  candidates,
  onClose,
  onDone,
}: {
  candidates: OrderCandidate[];
  onClose: () => void;
  onDone: (orderId: string, message: string) => void;
}) {
  const rates = useRates();
  const openOrders = useListOrdersQuery({ page: 1, limit: 100, status: "open" }).data?.data.items ?? [];
  const [target, setTarget] = useState<string>(NEW_ORDER);
  const [name, setName] = useState("");
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [currency, setCurrency] = useState<CurrencyForm>(emptyCurrency);
  const defaultHostess = useDefaultHostess();
  const [hostessChange, setHostess] = useState<HostessForm | null>(null);
  const hostess = hostessChange ?? defaultHostess;
  const [items, setItems] = useState(candidates);
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(candidates.map((item) => [item.key, { quantity: String(item.quantity), price: item.price ? String(item.price) : "", url: item.url ?? "", variant: "" }])),
  );
  const [localError, setLocalError] = useState("");
  const [create, createState] = useCreateOrderMutation();
  const [add, addState] = useAddOrderLinesMutation();

  // The last cost is in ETB: it's cleared when pricing in USD, and comes back for ETB
  const changeCurrency = (next: CurrencyForm) => {
    if (next.currency !== currency.currency) {
      setRows((current) =>
        Object.fromEntries(
          Object.entries(current).map(([key, row]) => {
            const start = candidates.find((item) => item.key === key)?.price;
            if (!start) return [key, row];
            if (next.currency === "USD" && row.price === String(start)) return [key, { ...row, price: "" }];
            if (next.currency === "ETB" && row.price === "") return [key, { ...row, price: String(start) }];
            return [key, row];
          }),
        ),
      );
    }
    setCurrency(next);
  };

  const change = (key: string, update: Partial<Row>) => {
    setRows((current) => ({ ...current, [key]: { ...current[key], ...update } }));
    setLocalError("");
  };

  const total = items.reduce((sum, item) => {
    const etb = etbOf(rows[item.key].price, currency, rates);
    return etb === null ? sum : sum + etb * Number(rows[item.key].quantity || 0);
  }, 0);

  // Hostess price on a new order: per unit, for every unit
  const hostessPrice = target === NEW_ORDER ? toHostessPrice(hostess) : null;
  const hostessTotal =
    typeof hostessPrice === "number" ? items.reduce((sum, item) => sum + hostessPrice * Number(rows[item.key].quantity || 0), 0) : 0;

  const submit = async () => {
    if (!items.length) return setLocalError("Nothing is chosen.");
    const lines: OrderLineInput[] = [];
    for (const item of items) {
      const row = rows[item.key];
      const quantity = Number(row.quantity);
      if (!(quantity >= 1)) return setLocalError(`${item.name}: the quantity is at least 1.`);
      const price = toOrderPrice(row.price, currency, rates);
      if (typeof price === "string") return setLocalError(`${item.name}: ${price.toLowerCase()}`);
      const url = row.url.trim();
      if (item.isNew && url && !/^https?:\/\/\S+\.\S+/i.test(url)) return setLocalError(`${item.name}: enter a full link, starting with http:// or https://`);
      lines.push({
        ...(item.wishlistItemId ? { wishlistItemId: item.wishlistItemId } : { variationId: item.variationId }),
        ...(item.isNew && url ? { url } : {}),
        ...(item.isNew && row.variant.trim() ? { variantName: row.variant.trim() } : {}),
        ...price,
        quantity,
      });
    }
    setLocalError("");
    const count = `${lines.length} ${lines.length === 1 ? "product" : "products"}`;
    if (target === NEW_ORDER) {
      const hostessPrice = toHostessPrice(hostess);
      if (typeof hostessPrice === "string") return setLocalError(hostessPrice);
      const result = await create({ name: name.trim() || null, supplierId: supplier?.id ?? null, hostessPrice, lines });
      if (result.data) onDone(result.data.data.id, `${result.data.data.code} created with ${count}.`);
    } else {
      const result = await add({ orderId: target, lines });
      if (result.data) onDone(target, `${count} added to ${result.data.data.code}.`);
    }
  };

  return (
    <FormDialog
      title={`Order ${items.length} ${items.length === 1 ? "product" : "products"}`}
      submitLabel={target === NEW_ORDER ? "Create order" : "Add to order"}
      isLoading={createState.isLoading || addState.isLoading}
      error={localError || getErrorMessage(createState.error || addState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <Combobox
        label="Order"
        isRequired
        value={target}
        onChange={(value) => setTarget(value ?? NEW_ORDER)}
        options={[
          { value: NEW_ORDER, label: "A new order", description: "Gets the next order number" },
          ...openOrders.map((order) => ({
            value: order.id,
            label: `${order.code}${order.name ? ` · ${order.name}` : ""}`,
            description: [orderStatusLabels[order.status], order.supplier?.name, `${order.lineCount} products`].filter(Boolean).join(" · "),
          })),
        ]}
      />
      {target === NEW_ORDER && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name (optional)">
            <input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} placeholder="December restock" className={inputClasses} />
          </Field>
          <SupplierSelect value={supplier} onChange={setSupplier} isOptional />
          <div className="sm:col-span-2">
            <HostessField value={hostess} onChange={(value) => (setHostess(value), setLocalError(""))} />
          </div>
        </div>
      )}
      <CurrencyFields value={currency} onChange={(value) => (changeCurrency(value), setLocalError(""))} rates={rates} />

      <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
        {items.map((item) => {
          const row = rows[item.key];
          return (
            <li key={item.key} className="space-y-2 p-3">
              <div className="flex items-center gap-3">
                {item.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.photoUrl} alt="" className="size-10 shrink-0 rounded-md border border-gray-200 object-cover" />
                ) : (
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400">
                    {item.isNew ? <Sparkles className="size-4" aria-hidden /> : <Package className="size-4" aria-hidden />}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium break-words text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">{[item.isNew && "New product", item.hint].filter(Boolean).join(" · ")}</p>
                </div>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems(items.filter((other) => other.key !== item.key))}
                    aria-label={`Leave ${item.name} out`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-red-700"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-[6rem_1fr] gap-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-gray-600">Quantity</span>
                  <input
                    inputMode="numeric"
                    value={row.quantity}
                    onChange={(event) => change(item.key, { quantity: wholeText(event.target.value).slice(0, 7) })}
                    className={`${inputClasses} text-center tabular-nums`}
                  />
                </label>
                <div>
                  <span className="mb-1 block text-xs font-medium text-gray-600">
                    Price of one, {currency.currency} <span className="font-normal text-gray-500">(optional)</span>
                  </span>
                  <PriceInput compact label={`Price of one ${item.name}`} value={row.price} onChange={(price) => change(item.key, { price })} currency={currency.currency} form={currency} rates={rates} />
                </div>
              </div>
              {item.isNew && (
                <div className="grid gap-2 sm:grid-cols-[10rem_1fr]">
                  <input
                    aria-label={`Size or shade of ${item.name}`}
                    value={row.variant}
                    maxLength={80}
                    onChange={(event) => change(item.key, { variant: event.target.value })}
                    placeholder="Size or shade: 50 ml"
                    className={inputClasses}
                  />
                  <input
                    aria-label={`Link for ${item.name}`}
                    value={row.url}
                    inputMode="url"
                    maxLength={1000}
                    onChange={(event) => change(item.key, { url: event.target.value })}
                    placeholder="Link (optional) https://…"
                    className={inputClasses}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {total > 0 && (
        <p className="text-right text-sm text-gray-700">
          {hostessTotal > 0 && (
            <span className="mr-2 text-xs text-gray-500">
              {formatMoney(total)} + hostess {formatMoney(hostessTotal)} =
            </span>
          )}
          Total <strong className="font-semibold text-gray-900">{formatMoney(total + hostessTotal)}</strong>
        </p>
      )}
    </FormDialog>
  );
}
