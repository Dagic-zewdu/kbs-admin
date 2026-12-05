"use client";

import { useState } from "react";
import { Field, inputClasses } from "@/components/inventory/field";
import { FormDialog } from "@/components/inventory/form-dialog";
import { SupplierSelect } from "@/components/suppliers/supplier-select";
import { getErrorMessage } from "@/lib/api-error";
import { useCreateOrderMutation, useUpdateOrderMutation } from "@/store/api/orders.api";
import { useGetSupplierQuery } from "@/store/api/suppliers.api";
import type { OrderSummary } from "@/types/order";
import type { Supplier } from "@/types/supplier";
import { HostessField, hostessFormOf, toHostessPrice, useDefaultHostess, type HostessForm } from "./hostess-field";

/** Name, supplier and note of an order. All optional: the order number is enough. */
export function OrderDialog({ order, onClose, onDone }: { order?: OrderSummary; onClose: () => void; onDone: (id: string, message: string) => void }) {
  const [name, setName] = useState(order?.name ?? "");
  const [note, setNote] = useState(order?.note ?? "");
  // A new order starts with the Settings hostess price, until it's changed here
  const defaultHostess = useDefaultHostess();
  const [hostessChange, setHostess] = useState<HostessForm | null>(order ? hostessFormOf(order.hostessPrice) : null);
  const hostess = hostessChange ?? defaultHostess;
  const [localError, setLocalError] = useState("");
  // The saved supplier, until another one is chosen
  const [chosen, setChosen] = useState<Supplier | null | undefined>(undefined);
  const saved = useGetSupplierQuery(order?.supplier?.id ?? "", { skip: !order?.supplier }).data?.data ?? null;
  const supplier = chosen === undefined ? saved : chosen;
  const [create, createState] = useCreateOrderMutation();
  const [update, updateState] = useUpdateOrderMutation();

  const submit = async () => {
    const hostessPrice = toHostessPrice(hostess);
    if (typeof hostessPrice === "string") return setLocalError(hostessPrice);
    setLocalError("");
    const body = { name: name.trim() || null, note: note.trim() || null, supplierId: supplier?.id ?? null, hostessPrice };
    if (order) {
      const result = await update({ id: order.id, ...body, ...(chosen === undefined ? { supplierId: undefined } : {}) });
      if (result.data) onDone(order.id, "Order saved.");
    } else {
      const result = await create(body);
      if (result.data) onDone(result.data.data.id, `${result.data.data.code} created. Add its products.`);
    }
  };

  return (
    <FormDialog
      title={order ? `Edit ${order.code}` : "New supplier order"}
      submitLabel={order ? "Save" : "Create order"}
      isLoading={createState.isLoading || updateState.isLoading}
      error={localError || getErrorMessage(createState.error || updateState.error)}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name (optional)">
        <input value={name} maxLength={100} autoFocus onChange={(event) => setName(event.target.value)} placeholder="December restock" className={inputClasses} />
      </Field>
      <SupplierSelect value={supplier} onChange={setChosen} isOptional />
      <Field label="Note (optional)">
        <input value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="Ship by air" className={inputClasses} />
      </Field>
      <HostessField value={hostess} onChange={(value) => (setHostess(value), setLocalError(""))} />
    </FormDialog>
  );
}
