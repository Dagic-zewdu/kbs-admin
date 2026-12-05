"use client";

import { Minus, Package, Plus } from "lucide-react";
import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Combobox } from "@/components/ui/combobox";
import { IconButton } from "@/components/ui/icon-button";
import { PhotoField, ProductNameField } from "@/components/wishlists/item-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { wholeText } from "@/lib/numbers";
import { useAddOrderLinesMutation, useUpdateOrderLineMutation } from "@/store/api/orders.api";
import type { OrderLine } from "@/types/order";
import type { ProductSummary } from "@/types/product";
import { formatMoney } from "./money";
import { CurrencyFields, currencyOf, emptyCurrency, PriceInput, rateOf, toOrderPrice, useRates, type CurrencyForm } from "./price-fields";
import { SupplierPriceInput, toSupplierPrice } from "./supplier-price";
import { LineHostessInput, toHostessText } from "./line-hostess";

const isLink = (text: string) => /^https?:\/\/\S+\.\S+/i.test(text);

/** How many units, with − and + */
export function QuantityField({ text, onChange, label = "Quantity", min = 1 }: { text: string; onChange: (text: string) => void; label?: string; min?: number }) {
  const value = Number(text || 0);
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-600">*</span>
      </span>
      <div className="flex items-center gap-2">
        <IconButton icon={Minus} label="One less" onClick={() => onChange(String(Math.max(min, value - 1)))} disabled={value <= min} />
        <input
          aria-label={label}
          inputMode="numeric"
          value={text}
          onChange={(event) => onChange(wholeText(event.target.value).slice(0, 7))}
          className="h-11 w-24 rounded-lg border border-gray-300 px-3 text-center text-sm tabular-nums focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none"
        />
        <IconButton icon={Plus} label="One more" onClick={() => onChange(String(value + 1))} />
      </div>
    </div>
  );
}

/** Add one product to an order: one of ours (and its variation) or a new one by name, with its price */
export function AddLineDialog({ orderId, orderHostess, onClose, onDone }: { orderId: string; orderHostess: number | null; onClose: () => void; onDone: (message: string) => void }) {
  const rates = useRates();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<ProductSummary | null>(null);
  const [variationId, setVariationId] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [variant, setVariant] = useState("");
  const [photo, setPhoto] = useState<{ id: string; url: string | null } | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [priceText, setPriceText] = useState("");
  const [supplierText, setSupplierText] = useState("");
  const [hostessText, setHostessText] = useState("");
  const [currency, setCurrency] = useState<CurrencyForm>(emptyCurrency);
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [add, addState] = useAddOrderLinesMutation();
  const variations = picked?.codes ?? [];
  const needsVariation = variations.length > 1;

  const submit = async () => {
    const units = Number(quantity);
    if (!text.trim()) return setLocalError("Type the product name.");
    if (picked && needsVariation && !variationId) return setLocalError("Choose which variation to order.");
    if (!(units >= 1)) return setLocalError("The quantity is at least 1.");
    if (!picked && url.trim() && !isLink(url.trim())) return setLocalError("Enter a full link, starting with http:// or https://");
    const price = toOrderPrice(priceText, currency, rates);
    if (typeof price === "string") return setLocalError(price);
    const supplierPrice = toSupplierPrice(supplierText);
    if (typeof supplierPrice === "string") return setLocalError(supplierPrice);
    const hostessPrice = toHostessText(hostessText);
    if (typeof hostessPrice === "string") return setLocalError(hostessPrice);
    setLocalError("");
    const product = picked
      ? { variationId: needsVariation ? variationId! : variations[0].id }
      : { name: text.trim(), variantName: variant.trim() || null, url: url.trim() || null, photoFileId: photo?.id ?? null };
    const result = await add({ orderId, lines: [{ ...product, ...price, ...(supplierPrice !== null ? { supplierPrice } : {}), ...(hostessPrice !== null ? { hostessPrice } : {}), quantity: units, note: note.trim() || null }] });
    if (result.data) {
      const label = picked
        ? needsVariation
          ? `${picked.name} · ${variations.find((item) => item.id === variationId)?.name}`
          : picked.name
        : [text.trim(), variant.trim()].filter(Boolean).join(" · ");
      onDone(`${label} added (${units} × ${formatMoney(price.unitPrice, price.currency)}).`);
    }
  };

  return (
    <FormDialog title="Add a product to the order" submitLabel="Add to order" isLoading={addState.isLoading} error={localError || getErrorMessage(addState.error)} onSubmit={submit} onClose={onClose}>
      <ProductNameField
        text={text}
        picked={picked}
        onText={(value) => {
          setText(value);
          setPicked(null);
          setVariationId(null);
        }}
        onPick={(product) => {
          setPicked(product);
          setText(product.name);
          setVariationId(product.codes.length === 1 ? product.codes[0].id : null);
          setUrl("");
          setPhoto(null);
        }}
      />
      {picked && (
        <p className="flex items-center gap-1.5 text-xs text-emerald-700">
          <Package className="size-3.5" aria-hidden /> One of your products{picked.onHand === 0 ? " · none in stock" : ` · ${picked.onHand} in stock`}
        </p>
      )}
      {picked && needsVariation && (
        <Combobox
          label="Which variation?"
          isRequired
          value={variationId}
          onChange={setVariationId}
          options={variations.map((item) => ({ value: item.id, label: item.name || item.sku, description: `SKU ${item.sku}` }))}
          placeholder="Choose the size or shade"
        />
      )}
      {!picked && text.trim() && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Size or shade (optional)">
            <input value={variant} onChange={(event) => setVariant(event.target.value)} maxLength={80} placeholder="50 ml" className={inputClasses} />
          </Field>
          <Field label="Link (optional)">
            <input value={url} onChange={(event) => setUrl(event.target.value)} inputMode="url" maxLength={1000} placeholder="https://…" className={inputClasses} />
          </Field>
          <PhotoField photo={photo} onChange={setPhoto} onError={setLocalError} />
        </div>
      )}
      <CurrencyFields value={currency} onChange={setCurrency} rates={rates} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PriceInput value={priceText} onChange={setPriceText} currency={currency.currency} form={currency} rates={rates} />
        <QuantityField text={quantity} onChange={setQuantity} />
      </div>
      <SupplierPriceInput
        value={supplierText}
        onChange={setSupplierText}
        currency={currency.currency}
        ourPrice={priceText ? Number(priceText) : null}
        rate={currency.currency === "USD" ? (rateOf(currency, rates)?.rate ?? null) : 1}
      />
      <LineHostessInput value={hostessText} onChange={setHostessText} orderHostess={orderHostess} />
      <Field label="Note (optional)">
        <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} placeholder="Shade 02" className={inputClasses} />
      </Field>
    </FormDialog>
  );
}

/** Change an order product: quantity, price and note; for a new product its name, link and photo */
export function EditLineDialog({
  orderId,
  orderHostess,
  line,
  onClose,
  onDone,
}: {
  orderId: string;
  orderHostess: number | null;
  line: OrderLine;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const rates = useRates();
  const [name, setName] = useState(line.typedName ?? line.name);
  const [variant, setVariant] = useState(line.variantName ?? "");
  const [url, setUrl] = useState(line.url ?? "");
  const [photo, setPhoto] = useState<{ id: string; url: string | null } | null>(line.photo?.isOwn ? { id: line.photo.fileId, url: line.photo.url } : null);
  const [quantity, setQuantity] = useState(String(line.quantity));
  const [priceText, setPriceText] = useState(String(line.unitPrice));
  const [supplierText, setSupplierText] = useState(line.supplierPrice === null ? "" : String(line.supplierPrice));
  const [hostessText, setHostessText] = useState(line.ownHostessPrice === null ? "" : String(line.ownHostessPrice));
  const [currency, setCurrency] = useState<CurrencyForm | null>(null);
  const currencyForm = currency ?? currencyOf(line, rates);
  const [note, setNote] = useState(line.note ?? "");
  const [localError, setLocalError] = useState("");
  const [update, updateState] = useUpdateOrderLineMutation();
  const min = Math.max(1, line.receivedQuantity);

  const submit = async () => {
    const units = Number(quantity);
    if (line.isNew && !name.trim()) return setLocalError("Enter the product name.");
    if (!(units >= min)) return setLocalError(line.receivedQuantity ? `${line.receivedQuantity} already arrived: the quantity is at least that.` : "The quantity is at least 1.");
    if (line.isNew && url.trim() && !isLink(url.trim())) return setLocalError("Enter a full link, starting with http:// or https://");
    const price = toOrderPrice(priceText, currencyForm, rates);
    if (typeof price === "string") return setLocalError(price);
    const supplierPrice = toSupplierPrice(supplierText);
    if (typeof supplierPrice === "string") return setLocalError(supplierPrice);
    const hostessPrice = toHostessText(hostessText);
    if (typeof hostessPrice === "string") return setLocalError(hostessPrice);
    setLocalError("");
    const result = await update({
      orderId,
      lineId: line.id,
      ...price,
      supplierPrice,
      hostessPrice,
      quantity: units,
      note: note.trim() || null,
      ...(line.isNew ? { name: name.trim(), variantName: variant.trim() || null, url: url.trim() || null, photoFileId: photo?.id ?? null } : {}),
    });
    if (result.data) onDone("Saved.");
  };

  return (
    <FormDialog title={`Edit ${line.name}`} submitLabel="Save" isLoading={updateState.isLoading} error={localError || getErrorMessage(updateState.error)} onSubmit={submit} onClose={onClose}>
      {line.isNew ? (
        <>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <Field label="Product name" isRequired>
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={200} className={inputClasses} />
            </Field>
            <Field label="Size or shade">
              <input value={variant} onChange={(event) => setVariant(event.target.value)} maxLength={80} placeholder="50 ml" className={inputClasses} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Link (optional)">
              <input value={url} onChange={(event) => setUrl(event.target.value)} inputMode="url" maxLength={1000} placeholder="https://…" className={inputClasses} />
            </Field>
            <PhotoField photo={photo} onChange={setPhoto} onError={setLocalError} />
          </div>
        </>
      ) : (
        <p className="text-sm text-gray-600">The name and photo come from the product.</p>
      )}
      <CurrencyFields value={currencyForm} onChange={setCurrency} rates={rates} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PriceInput value={priceText} onChange={setPriceText} currency={currencyForm.currency} form={currencyForm} rates={rates} />
        <QuantityField text={quantity} onChange={setQuantity} min={min} />
      </div>
      <SupplierPriceInput
        value={supplierText}
        onChange={setSupplierText}
        currency={currencyForm.currency}
        ourPrice={priceText ? Number(priceText) : null}
        rate={currencyForm.currency === "USD" ? (rateOf(currencyForm, rates)?.rate ?? null) : 1}
      />
      <LineHostessInput value={hostessText} onChange={setHostessText} orderHostess={orderHostess} />
      <Field label="Note (optional)">
        <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} className={inputClasses} />
      </Field>
    </FormDialog>
  );
}

/** A new product on the order was registered: pick it, so the order line can go into stock */
export function LinkProductDialog({ orderId, line, onClose, onDone }: { orderId: string; line: OrderLine; onClose: () => void; onDone: (message: string) => void }) {
  const [text, setText] = useState(line.typedName ?? line.name);
  const [picked, setPicked] = useState<ProductSummary | null>(null);
  const [variationId, setVariationId] = useState<string | null>(null);
  const [localError, setLocalError] = useState("");
  const [update, updateState] = useUpdateOrderLineMutation();
  const variations = picked?.codes ?? [];

  const submit = async () => {
    if (!picked) return setLocalError("Pick the registered product from the list.");
    const chosen = variations.length > 1 ? variationId : variations[0]?.id;
    if (!chosen) return setLocalError("Choose the variation.");
    setLocalError("");
    const result = await update({ orderId, lineId: line.id, variationId: chosen });
    if (result.data) onDone(`${line.name} is now ${picked.name}. Add it to stock when it arrives.`);
  };

  return (
    <FormDialog title="Pick the registered product" submitLabel="Use this product" isLoading={updateState.isLoading} error={localError || getErrorMessage(updateState.error)} onSubmit={submit} onClose={onClose}>
      <p className="text-sm text-gray-600">
        <strong className="font-semibold text-gray-900">{line.name}</strong> was a new product. Once it&apos;s registered, pick it here.
      </p>
      <ProductNameField
        text={text}
        picked={picked}
        onText={(value) => {
          setText(value);
          setPicked(null);
          setVariationId(null);
        }}
        onPick={(product) => {
          setPicked(product);
          setText(product.name);
          setVariationId(product.codes.length === 1 ? product.codes[0].id : null);
        }}
      />
      {picked && variations.length > 1 && (
        <Combobox
          label="Which variation?"
          isRequired
          value={variationId}
          onChange={setVariationId}
          options={variations.map((item) => ({ value: item.id, label: item.name || item.sku, description: `SKU ${item.sku}` }))}
          placeholder="Choose the size or shade"
        />
      )}
    </FormDialog>
  );
}
