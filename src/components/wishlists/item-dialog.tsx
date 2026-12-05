"use client";

import clsx from "clsx";
import { ImagePlus, Loader2, Minus, Package, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { Combobox } from "@/components/ui/combobox";
import { IconButton } from "@/components/ui/icon-button";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getErrorMessage } from "@/lib/api-error";
import { wholeText } from "@/lib/numbers";
import { useListProductsQuery, useUploadProductPhotoMutation } from "@/store/api/products.api";
import { useAddWishlistItemMutation, useListWishlistsQuery, useUpdateWishlistItemMutation } from "@/store/api/wishlists.api";
import type { ProductSummary } from "@/types/product";
import type { WishlistItem } from "@/types/wishlist";

const MAX_PHOTO = 5 * 1024 * 1024;

/**
 * One text box: typing lists the company's products that match. Picking one = a registered product;
 * text that matches nothing simply stays as the name of a new product (there is no "Create" row).
 */
export function ProductNameField({ text, picked, onText, onPick }: { text: string; picked: ProductSummary | null; onText: (text: string) => void; onPick: (product: ProductSummary) => void }) {
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const search = useDebouncedValue(text.trim(), 250);
  const { data, isFetching } = useListProductsQuery({ page: 1, limit: 8, search, status: "all", sort: "name" }, { skip: search.length < 2 || Boolean(picked) });
  const matches = search.length >= 2 && !picked ? (data?.data.items ?? []) : [];
  const showList = isOpen && matches.length > 0;

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const choose = (product: ProductSummary) => {
    onPick(product);
    setIsOpen(false);
  };

  return (
    <div ref={boxRef} className="relative space-y-1.5">
      <label htmlFor={`${listId}-input`} className="block text-sm font-medium text-gray-700">
        Product <span className="text-red-600">*</span>
      </label>
      <div className="relative">
        <input
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          autoComplete="off"
          autoFocus
          value={text}
          maxLength={200}
          placeholder="Type the product name"
          onChange={(event) => {
            onText(event.target.value);
            setIsOpen(true);
            setActive(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (!showList) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setActive((current) => (current + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
            } else if (event.key === "Enter") {
              event.preventDefault();
              choose(matches[Math.min(active, matches.length - 1)]);
            } else if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setIsOpen(false);
            }
          }}
          className={clsx(inputClasses, "pr-9")}
        />
        {isFetching && <Loader2 className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-gray-400" aria-hidden />}
      </div>
      {showList && (
        <ul id={listId} role="listbox" aria-label="Your products" className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          {matches.map((product, index) => (
            <li
              key={product.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={active === index}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(product)}
              className={clsx("flex min-h-11 cursor-pointer items-center gap-3 px-3 py-1.5 text-sm", active === index && "bg-brand-50")}
            >
              {product.mainPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.mainPhotoUrl} alt="" className="size-9 shrink-0 rounded-md border border-gray-200 object-cover" />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400">
                  <Package className="size-4" aria-hidden />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-gray-900">{product.name}</span>
                <span className="block truncate text-xs text-gray-500">
                  {[product.brand?.name, product.variationsCount > 1 && `${product.variationsCount} variations`, `${product.onHand} in stock`].filter(Boolean).join(" · ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {!picked && text.trim().length > 0 && !(isOpen && matches.length) && (
        <p className="flex items-center gap-1.5 text-xs text-gray-600">
          <Sparkles className="size-3.5 text-brand-600" aria-hidden />
          {isFetching ? "Looking in your products…" : "Not in your products: it's saved as a new product. Add a link or photo if you have one."}
        </p>
      )}
    </div>
  );
}

export function PhotoField({ photo, onChange, onError }: { photo: { id: string; url: string | null } | null; onChange: (photo: { id: string; url: string | null } | null) => void; onError: (message: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [upload, uploadState] = useUploadProductPhotoMutation();
  const pick = async (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return onError("The photo is a PNG, JPEG or WebP image.");
    if (file.size > MAX_PHOTO) return onError("The photo is at most 5 MB.");
    onError("");
    const result = await upload(file);
    if (result.data) onChange({ id: result.data.data.id, url: result.data.data.url });
    else onError(getErrorMessage(result.error));
  };
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">Photo (optional)</span>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => pick(event.target.files?.[0])} />
      {photo ? (
        <div className="relative inline-block">
          {photo.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.url} alt="Product" className="h-28 rounded-lg border border-gray-200 object-cover" />
          )}
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove the photo"
            className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full bg-white text-gray-600 shadow ring-1 ring-gray-200 hover:text-red-700"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploadState.isLoading}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-gray-300 px-4 text-sm text-gray-700 hover:border-brand-400"
        >
          {uploadState.isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />} Add a photo
        </button>
      )}
    </div>
  );
}

function AskedField({ text, onChange }: { text: string; onChange: (text: string) => void }) {
  const value = Number(text || 0);
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">Times asked</span>
      <div className="flex items-center gap-2">
        <IconButton icon={Minus} label="One less" onClick={() => onChange(String(Math.max(1, value - 1)))} disabled={value <= 1} />
        <input
          aria-label="Times asked"
          inputMode="numeric"
          value={text}
          onChange={(event) => onChange(wholeText(event.target.value).slice(0, 6))}
          className="h-11 w-20 rounded-lg border border-gray-300 px-3 text-center text-sm tabular-nums focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <IconButton icon={Plus} label="One more" onClick={() => onChange(String(Math.min(100_000, value + 1)))} />
      </div>
    </div>
  );
}

/** Add a product to a wishlist: one of ours (and its variation), or a new one by name */
export function AddItemDialog({ wishlistId, onClose, onDone }: { wishlistId: string; onClose: () => void; onDone: (message: string) => void }) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<ProductSummary | null>(null);
  const [variationId, setVariationId] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [photo, setPhoto] = useState<{ id: string; url: string | null } | null>(null);
  const [asked, setAsked] = useState("1");
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [add, addState] = useAddWishlistItemMutation();
  const variations = picked?.codes ?? [];
  const needsVariation = variations.length > 1;

  const submit = async () => {
    const quantity = Number(asked);
    if (!text.trim()) return setLocalError("Type the product name.");
    if (picked && needsVariation && !variationId) return setLocalError("Choose which variation customers ask for.");
    if (!(quantity >= 1)) return setLocalError("Times asked is at least 1.");
    if (!picked && url.trim() && !/^https?:\/\/\S+\.\S+/i.test(url.trim())) return setLocalError("Enter a full link, starting with http:// or https://");
    setLocalError("");
    const body = picked
      ? { variationId: needsVariation ? variationId! : variations[0].id, quantity, note: note.trim() || null }
      : { name: text.trim(), url: url.trim() || null, photoFileId: photo?.id ?? null, quantity, note: note.trim() || null };
    const result = await add({ wishlistId, ...body });
    if (result.data) {
      const label = picked ? (needsVariation ? `${picked.name} · ${variations.find((item) => item.id === variationId)?.name}` : picked.name) : text.trim();
      onDone(`${label} added (${quantity} asked).`);
    }
  };

  return (
    <FormDialog
      title="Add a wished product"
      submitLabel="Add to wishlist"
      isLoading={addState.isLoading}
      error={localError || getErrorMessage(addState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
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
          <Field label="Link (optional)">
            <input value={url} onChange={(event) => setUrl(event.target.value)} inputMode="url" maxLength={1000} placeholder="https://…" className={inputClasses} />
          </Field>
          <PhotoField photo={photo} onChange={setPhoto} onError={setLocalError} />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <AskedField text={asked} onChange={setAsked} />
        <Field label="Note (optional)">
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} placeholder="Asked on the TikTok live" className={inputClasses} />
        </Field>
      </div>
    </FormDialog>
  );
}

/** Change a wished product: times asked, note, and for a new product its name, link and photo; or move it to another open wishlist */
export function EditItemDialog({ item, onClose, onDone }: { item: WishlistItem; onClose: () => void; onDone: (message: string) => void }) {
  const [name, setName] = useState(item.name);
  const [url, setUrl] = useState(item.url ?? "");
  const [photo, setPhoto] = useState<{ id: string; url: string | null } | null>(item.photo?.isOwn ? { id: item.photo.fileId, url: item.photo.url } : null);
  const [asked, setAsked] = useState(String(item.quantity));
  const [note, setNote] = useState(item.note ?? "");
  const [moveTo, setMoveTo] = useState<string | null>(null);
  const [localError, setLocalError] = useState("");
  const [update, updateState] = useUpdateWishlistItemMutation();
  const others = useListWishlistsQuery({ page: 1, limit: 100, status: "open" }).data?.data.items.filter((wishlist) => wishlist.id !== item.wishlistId) ?? [];

  const submit = async () => {
    const quantity = Number(asked);
    if (item.isNew && !name.trim()) return setLocalError("Enter the product name.");
    if (!(quantity >= 1)) return setLocalError("Times asked is at least 1.");
    if (item.isNew && url.trim() && !/^https?:\/\/\S+\.\S+/i.test(url.trim())) return setLocalError("Enter a full link, starting with http:// or https://");
    setLocalError("");
    const result = await update({
      wishlistId: item.wishlistId,
      itemId: item.id,
      quantity,
      note: note.trim() || null,
      ...(item.isNew ? { name: name.trim(), url: url.trim() || null, photoFileId: photo?.id ?? null } : {}),
      ...(moveTo ? { moveTo } : {}),
    });
    if (!result.data) return;
    onDone(moveTo ? `Moved to ${others.find((wishlist) => wishlist.id === moveTo)?.name ?? "the other wishlist"}.` : "Saved.");
  };

  return (
    <FormDialog
      title={`Edit ${item.name}`}
      submitLabel="Save"
      isLoading={updateState.isLoading}
      error={localError || getErrorMessage(updateState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      {item.isNew ? (
        <>
          <Field label="Product name" isRequired>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={200} className={inputClasses} />
          </Field>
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
      <div className="grid gap-4 sm:grid-cols-2">
        <AskedField text={asked} onChange={setAsked} />
        <Field label="Note (optional)">
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} className={inputClasses} />
        </Field>
      </div>
      {others.length > 0 && (
        <Combobox
          label="Move to another open wishlist (optional)"
          value={moveTo}
          onChange={setMoveTo}
          clearable
          options={others.map((wishlist) => ({ value: wishlist.id, label: wishlist.name, description: `${wishlist.itemCount} products` }))}
          placeholder="Keep it here"
        />
      )}
    </FormDialog>
  );
}
