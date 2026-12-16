"use client";

import clsx from "clsx";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { QuantityField } from "@/components/orders/line-dialogs";
import { Combobox } from "@/components/ui/combobox";
import { ProductNameField } from "@/components/wishlists/item-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { formatPrice } from "@/lib/labels";
import { useCreateProductDiscountMutation, useUpdateProductDiscountMutation } from "@/store/api/discounts.api";
import { useGetVariationStockQuery } from "@/store/api/inventory.api";
import type { DiscountKind } from "@/types/discount";
import type { VariationStockDetail } from "@/types/inventory";
import type { ProductSummary } from "@/types/product";
import { DiscountInput } from "./discount-input";

interface Form {
  quantity: string;
  type: DiscountKind;
  value: string;
  reason: string;
}

const cents = (value: number) => Math.round(value * 100);

/**
 * Put some units of a product on discount, or change the discount it has.
 * Without a variation it first asks which product.
 */
export function ProductDiscountDialog({ variationId, onClose, onDone }: { variationId?: string; onClose: () => void; onDone: (message: string) => void }) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<ProductSummary | null>(null);
  const [pickedVariation, setPickedVariation] = useState<string | null>(null);
  const chosen = variationId ?? pickedVariation;
  const { currentData, error: loadError } = useGetVariationStockQuery(chosen ?? "", { skip: !chosen });
  const stock = chosen ? currentData?.data : undefined;
  const current = stock?.discount ?? null;

  // What was typed; until then, the discount it has now
  const [typed, setTyped] = useState<Partial<Form>>({});
  const form: Form = { quantity: String(current?.left ?? 1), type: current?.type ?? "amount", value: current ? String(current.value) : "", reason: current?.reason ?? "", ...typed };
  const [localError, setLocalError] = useState("");
  const [create, createState] = useCreateProductDiscountMutation();
  const [update, updateState] = useUpdateProductDiscountMutation();

  const change = (next: Partial<Form>) => {
    setTyped((before) => ({ ...before, ...next }));
    setLocalError("");
    createState.reset();
    updateState.reset();
  };
  const pick = (id: string | null) => {
    setPickedVariation(id);
    setTyped({});
    setLocalError("");
    createState.reset();
  };

  const submit = async () => {
    if (!chosen) return setLocalError(picked ? "Choose the size or shade." : "Pick the product from the list.");
    if (!stock) return;
    const price = stock.variation.price;
    const units = Number(form.quantity);
    const value = Number(form.value);
    if (!price) return setLocalError("This product has no selling price yet.");
    if (!stock.stock.onHand) return setLocalError("None of it is in stock.");
    if (!(units >= 1)) return setLocalError("Enter how many units, at least 1.");
    if (units > stock.stock.onHand) return setLocalError(`Only ${stock.stock.onHand} in stock.`);
    if (!(value > 0)) return setLocalError("Enter how much off.");
    if (form.type === "percent" && value > 100) return setLocalError("A percent discount can be at most 100.");
    if (form.type === "amount" && cents(value) > cents(price)) return setLocalError(`The discount is more than the price (${formatPrice(price)}).`);
    const input = { quantity: units, type: form.type, value, reason: form.reason.trim() || null };
    const result = current ? await update({ id: current.id, ...input }) : await create({ variationId: chosen, ...input });
    if (result.data) onDone(`${units} ${units === 1 ? "unit" : "units"} of ${nameOf(stock)} on discount at ${formatPrice(result.data.data.price)}.`);
  };

  const error = localError || getErrorMessage(loadError) || getErrorMessage(createState.error || updateState.error);
  return (
    <FormDialog
      title={stock ? `${current ? "Change the discount of" : "Put on discount:"} ${nameOf(stock)}` : "Put a product on discount"}
      submitLabel={current ? "Save" : "Put on discount"}
      isLoading={createState.isLoading || updateState.isLoading}
      error={error}
      onSubmit={submit}
      onClose={onClose}
    >
      {!variationId && (
        <>
          <ProductNameField
            text={text}
            picked={picked}
            onText={(value) => {
              setText(value);
              setPicked(null);
              pick(null);
            }}
            onPick={(product) => {
              setText(product.name);
              setPicked(product);
              pick(product.codes.length === 1 ? product.codes[0].id : null);
            }}
          />
          {picked && picked.codes.length > 1 && (
            <Combobox
              label="Which variation?"
              isRequired
              value={pickedVariation}
              onChange={pick}
              options={picked.codes.map((item) => ({ value: item.id, label: item.name || item.sku, description: `SKU ${item.sku}` }))}
              placeholder="Choose the size or shade"
            />
          )}
        </>
      )}
      {chosen && !stock && !loadError && <Loader2 className="mx-auto size-6 animate-spin text-brand-600" aria-label="Loading" />}
      {stock && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <QuantityField label="Units on discount" text={form.quantity} onChange={(quantity) => change({ quantity })} />
              <p className="text-xs text-gray-500">{stock.stock.onHand} in stock. The others stay at the normal price.</p>
            </div>
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-gray-700">
                Off each unit <span className="text-red-600">*</span>
              </span>
              <DiscountInput type={form.type} value={form.value} onChange={change} label="Off each unit" />
            </div>
          </div>
          <Field label="Why (optional)">
            <input value={form.reason} onChange={(event) => change({ reason: event.target.value })} maxLength={200} placeholder="Damaged box, expires soon…" className={inputClasses} />
          </Field>
          <PriceChange stock={stock} form={form} />
        </>
      )}
    </FormDialog>
  );
}

const nameOf = (stock: VariationStockDetail) => [stock.product.name, stock.variation.name].filter(Boolean).join(" · ");

/** The new price and what is left of the profit */
function PriceChange({ stock, form }: { stock: VariationStockDetail; form: Form }) {
  const { price, costPrice } = stock.variation;
  const value = Number(form.value);
  if (!price || !(value > 0)) return null;
  const off = Math.min(form.type === "percent" ? Math.round((cents(price) * value) / 100) : cents(value), cents(price));
  const after = cents(price) - off;
  const profit = costPrice === null ? null : after - cents(costPrice);
  return (
    <div className={clsx("rounded-lg border p-3 text-sm", profit !== null && profit < 0 ? "border-red-200 bg-red-50 text-red-900" : "border-gray-200 bg-gray-50 text-gray-700")}>
      <p>
        <span className="text-gray-500 line-through">{formatPrice(price)}</span> <strong className="font-semibold">{formatPrice(after / 100)}</strong> each
      </p>
      {profit !== null && costPrice !== null && (
        <p className="mt-0.5">
          {profit < 0
            ? `You lose ${formatPrice(-profit / 100)} on each one (cost ${formatPrice(costPrice)}).`
            : `Profit ${formatPrice(profit / 100)} each, instead of ${formatPrice((cents(price) - cents(costPrice)) / 100)} (cost ${formatPrice(costPrice)}).`}
        </p>
      )}
    </div>
  );
}
