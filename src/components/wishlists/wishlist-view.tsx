"use client";

import clsx from "clsx";
import { ExternalLink, Heart, Loader2, Lock, LockOpen, Minus, Package, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { getErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/labels";
import { useDeleteWishlistMutation, useGetWishlistQuery, useRemoveWishlistItemMutation, useUpdateWishlistItemMutation, useUpdateWishlistMutation } from "@/store/api/wishlists.api";
import type { WishlistItem } from "@/types/wishlist";
import { AddItemDialog, EditItemDialog } from "./item-dialog";
import { WishlistStatusBadge } from "./status-badge";
import { WishlistDialog } from "./wishlist-dialog";

type OpenDialog = { type: "add" | "rename" | "close" | "delete" } | { type: "edit" | "remove"; item: WishlistItem } | null;

function ItemPhoto({ item }: { item: WishlistItem }) {
  if (item.photo?.url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.photo.url} alt="" className="size-14 shrink-0 rounded-lg border border-gray-200 object-cover" />;
  }
  return (
    <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
      {item.isNew ? <Sparkles className="size-5" aria-hidden /> : <Package className="size-5" aria-hidden />}
    </span>
  );
}

/** One wishlist: the wished products, most asked first */
export function WishlistView({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading, error } = useGetWishlistQuery(id);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState("");
  const [updateWishlist, wishlistState] = useUpdateWishlistMutation();
  const [deleteWishlist, deleteState] = useDeleteWishlistMutation();
  const [updateItem, itemState] = useUpdateWishlistItemMutation();
  const [removeItem, removeState] = useRemoveWishlistItemMutation();
  const [busyItem, setBusyItem] = useState<string | null>(null);

  if (isLoading) return <Loader2 className="mx-auto mt-16 size-6 animate-spin text-brand-600" aria-label="Loading" />;
  if (!data) return <p className="py-16 text-center text-sm text-red-600">{getErrorMessage(error) || "Not found"}</p>;
  const wishlist = data.data;
  const isOpen = wishlist.status === "open";
  const close = () => setDialog(null);
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
  };

  const changeAsked = async (item: WishlistItem, by: number) => {
    setNotice("");
    setBusyItem(item.id);
    await updateItem({ wishlistId: id, itemId: item.id, quantity: item.quantity + by });
    setBusyItem(null);
  };

  const actionError = getErrorMessage(wishlistState.error || itemState.error || deleteState.error);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title={wishlist.name}
        backHref="/wishlists"
        actions={
          <>
            {wishlist.status !== "ordered" && (
              <Button type="button" variant="secondary" onClick={() => setDialog({ type: "close" })}>
                {isOpen ? <Lock className="size-4" aria-hidden /> : <LockOpen className="size-4" aria-hidden />} {isOpen ? "Close" : "Reopen"}
              </Button>
            )}
            {isOpen && (
              <Button type="button" variant="secondary" onClick={() => setDialog({ type: "rename" })}>
                <Pencil className="size-4" aria-hidden /> Edit
              </Button>
            )}
            {isOpen && (
              <Button type="button" onClick={() => setDialog({ type: "add" })}>
                <Plus className="size-4" aria-hidden /> Add product
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600">
        <WishlistStatusBadge status={wishlist.status} />
        <span>
          <strong className="font-semibold text-gray-900">{wishlist.itemCount}</strong> {wishlist.itemCount === 1 ? "product" : "products"} ·{" "}
          <strong className="font-semibold text-gray-900">{wishlist.totalAsked}</strong> times asked
        </span>
        {wishlist.note && <span className="break-words">· {wishlist.note}</span>}
        <span className="text-gray-500">
          · created {formatDateTime(wishlist.createdAt)}
          {wishlist.by && ` by ${wishlist.by}`}
        </span>
      </div>
      {wishlist.status === "closed" && <Alert>This wishlist is closed. Reopen it to add or change products.</Alert>}
      {wishlist.status === "ordered" && <Alert>This wishlist became a supplier order. It can&apos;t change any more.</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {wishlist.items.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Heart className="mx-auto size-8 text-gray-300" aria-hidden />
            <p className="mt-2 text-sm text-gray-600">No products yet. Add what customers ask for.</p>
            {isOpen && (
              <Button type="button" className="mt-4" onClick={() => setDialog({ type: "add" })}>
                <Plus className="size-4" aria-hidden /> Add product
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {wishlist.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
                <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
                  <ItemPhoto item={item} />
                  <div className="min-w-0">
                    <p className="font-medium break-words text-gray-900">
                      {item.variation ? (
                        <Link href={`/inventory/${item.variation.id}`} className="hover:text-brand-700 hover:underline">
                          {item.name}
                        </Link>
                      ) : (
                        item.name
                      )}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                      {item.isNew ? (
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">New product</span>
                      ) : (
                        <span className={clsx("font-medium", item.onHand ? "text-emerald-700" : "text-red-700")}>{item.onHand ? `${item.onHand} in stock` : "Out of stock"}</span>
                      )}
                      {item.url && (
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                          Link <ExternalLink className="size-3" aria-hidden />
                        </a>
                      )}
                      {item.note && <span className="break-words">{item.note}</span>}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {isOpen && <IconButton icon={Minus} label={`One less ask for ${item.name}`} onClick={() => changeAsked(item, -1)} disabled={item.quantity <= 1 || busyItem === item.id} />}
                  <span className="min-w-16 text-center text-sm text-gray-600" aria-live="polite">
                    <strong className="block text-lg leading-tight font-semibold text-gray-900 tabular-nums">{item.quantity}</strong> asked
                  </span>
                  {isOpen && <IconButton icon={Plus} label={`One more ask for ${item.name}`} onClick={() => changeAsked(item, 1)} disabled={busyItem === item.id} />}
                  {isOpen && (
                    <>
                      <IconButton icon={Pencil} label={`Edit ${item.name}`} onClick={() => setDialog({ type: "edit", item })} />
                      <IconButton icon={Trash2} label={`Remove ${item.name}`} onClick={() => setDialog({ type: "remove", item })} />
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {wishlist.status !== "ordered" && (
        <div>
          <Button type="button" variant="ghost" className="text-red-700" onClick={() => setDialog({ type: "delete" })}>
            <Trash2 className="size-4" aria-hidden /> Delete wishlist
          </Button>
        </div>
      )}

      {dialog?.type === "add" && <AddItemDialog wishlistId={id} onClose={close} onDone={done} />}
      {dialog?.type === "edit" && <EditItemDialog item={dialog.item} onClose={close} onDone={done} />}
      {dialog?.type === "rename" && <WishlistDialog wishlist={wishlist} onClose={close} onDone={(_id, message) => done(message)} />}
      <ConfirmDialog
        open={dialog?.type === "remove"}
        title={dialog?.type === "remove" ? `Remove ${dialog.item.name}?` : ""}
        description="It comes off this wishlist with its asked count."
        confirmLabel="Remove"
        tone="danger"
        isLoading={removeState.isLoading}
        onConfirm={async () => {
          if (dialog?.type !== "remove") return;
          const result = await removeItem({ wishlistId: id, itemId: dialog.item.id });
          if (result.data) done(`${dialog.item.name} removed.`);
        }}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog?.type === "close"}
        title={isOpen ? "Close this wishlist?" : "Reopen this wishlist?"}
        description={isOpen ? "It stays in the list as Closed and can't change until you reopen it. Its products leave Most wished." : "You can add and change products again."}
        confirmLabel={isOpen ? "Close wishlist" : "Reopen"}
        isLoading={wishlistState.isLoading}
        onConfirm={async () => {
          const result = await updateWishlist({ id, status: isOpen ? "closed" : "open" });
          if (result.data) done(isOpen ? "Wishlist closed." : "Wishlist reopened.");
        }}
        onCancel={close}
      />
      <ConfirmDialog
        open={dialog?.type === "delete"}
        title={`Delete ${wishlist.name}?`}
        description={`Its ${wishlist.itemCount} ${wishlist.itemCount === 1 ? "product" : "products"} and their asked counts are deleted too. This can't be undone.`}
        confirmLabel="Delete"
        tone="danger"
        isLoading={deleteState.isLoading}
        onConfirm={async () => {
          const result = await deleteWishlist(id);
          if (result.data) router.push("/wishlists");
        }}
        onCancel={close}
      />
    </div>
  );
}
