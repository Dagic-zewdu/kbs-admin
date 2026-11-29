"use client";

import { Combobox } from "@/components/ui/combobox";
import { useListPaymentMethodsQuery } from "@/store/api/settings.api";
import { methodTypeLabels, type MethodType, type PaymentMethodOption } from "@/types/company-lists";

const GROUPS: MethodType[] = ["cash", "wallet", "bank", "other"];

/** The company's switched-on payment methods, in its order */
export const useMethods = () => {
  const { data, isLoading } = useListPaymentMethodsQuery();
  const methods = data?.data ?? [];
  return { methods, isLoading, cash: methods.find((method) => method.key === "cash") ?? methods[0] ?? null };
};

/** Paid by: cash, wallets and banks the company switched on in Settings, grouped and searchable */
export function MethodSelect({ value, onChange, label = "Paid by" }: { value: string; onChange: (methodId: string) => void; label?: string }) {
  const { methods, isLoading } = useMethods();
  const options = GROUPS.flatMap((type) =>
    methods
      .filter((method) => method.type === type)
      .map((method) => ({
        value: method.id,
        label: method.name,
        group: methodTypeLabels[type],
        description: accountLine(method) ?? undefined,
        keywords: method.accountNumber ?? "",
      })),
  );
  return (
    <Combobox
      label={label}
      isRequired
      value={value || null}
      onChange={(methodId) => methodId && onChange(methodId)}
      options={options}
      isLoading={isLoading}
      searchPlaceholder="Search Telebirr, CBE…"
      emptyText="No such method. Add it in Settings → Payment methods."
    />
  );
}

/** The account to pay into, when the company entered one */
export const accountLine = (method?: PaymentMethodOption | null) =>
  method?.accountNumber ? `${method.accountNumber}${method.accountHolder ? ` · ${method.accountHolder}` : ""}` : null;
