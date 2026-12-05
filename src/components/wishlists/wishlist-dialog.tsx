"use client";

import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { getErrorMessage } from "@/lib/api-error";
import { useCreateWishlistMutation, useUpdateWishlistMutation } from "@/store/api/wishlists.api";
import type { WishlistSummary } from "@/types/wishlist";

/** New wishlist, or rename one */
export function WishlistDialog({ wishlist, onClose, onDone }: { wishlist?: WishlistSummary; onClose: () => void; onDone: (id: string, message: string) => void }) {
  const [name, setName] = useState(wishlist?.name ?? "");
  const [note, setNote] = useState(wishlist?.note ?? "");
  const [localError, setLocalError] = useState("");
  const [create, createState] = useCreateWishlistMutation();
  const [update, updateState] = useUpdateWishlistMutation();

  const submit = async () => {
    if (!name.trim()) return setLocalError("Enter a name for the wishlist.");
    setLocalError("");
    const body = { name: name.trim(), note: note.trim() || null };
    const result = wishlist ? await update({ id: wishlist.id, ...body }) : await create(body);
    if (result.data) onDone(result.data.data.id, wishlist ? "Wishlist saved." : "Wishlist created. Add the products customers ask for.");
  };

  return (
    <FormDialog
      title={wishlist ? "Edit wishlist" : "New wishlist"}
      submitLabel={wishlist ? "Save" : "Create wishlist"}
      isLoading={createState.isLoading || updateState.isLoading}
      error={localError || getErrorMessage(createState.error || updateState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" isRequired>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="December requests" className={inputClasses} autoFocus />
      </Field>
      <Field label="Note (optional)">
        <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="From the TikTok lives" className={inputClasses} />
      </Field>
    </FormDialog>
  );
}
