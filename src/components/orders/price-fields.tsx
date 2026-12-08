"use client";

import clsx from "clsx";
import { inputClasses } from "@/components/inventory/field";
import { Combobox } from "@/components/ui/combobox";
import { formatRate } from "@/components/settings/exchange-rate-settings";
import { decimalText } from "@/lib/numbers";
import { useListExchangeRatesQuery } from "@/store/api/orders.api";
import type { ExchangeRate, OrderCurrency, OrderPrice } from "@/types/order";
import { formatMoney } from "./money";

/** A typed rate instead of one from Settings */
export const TYPED_RATE = "typed";

/** The currency and exchange rate of a price, while typing */
export interface CurrencyForm {
  currency: OrderCurrency;
  /** An exchange rate id from Settings, or TYPED_RATE */
  rateChoice: string;
  rateText: string;
}

export const emptyCurrency: CurrencyForm = { currency: "ETB", rateChoice: "", rateText: "" };

/** From a saved price: a rate that still matches one in Settings is chosen again */
export const currencyOf = (price: { currency: OrderCurrency; rate: number | null; rateName: string | null }, rates: ExchangeRate[]): CurrencyForm => {
  if (price.currency === "ETB") return emptyCurrency;
  const same = rates.find((rate) => rate.name === price.rateName && rate.rate === price.rate);
  return same ? { currency: "USD", rateChoice: same.id, rateText: "" } : { currency: "USD", rateChoice: TYPED_RATE, rateText: String(price.rate ?? "") };
};

/** The rate an order picks first: the default one (Bank rate), else the first */
export const defaultRate = (rates: ExchangeRate[]) => rates.find((rate) => rate.isDefault) ?? rates[0];

/** The rate in use: ETB for 1 USD, and its Settings name; null while it's missing */
export const rateOf = (form: CurrencyForm, rates: ExchangeRate[]) => {
  if (form.currency === "ETB") return { rate: 1, rateName: null };
  if (form.rateChoice === TYPED_RATE) {
    const typed = Number(form.rateText);
    return typed > 0 ? { rate: typed, rateName: null } : null;
  }
  const chosen = rates.find((rate) => rate.id === (form.rateChoice || defaultRate(rates)?.id));
  return chosen ? { rate: chosen.rate, rateName: chosen.name } : null;
};

/** The price to send (empty = 0, not known yet), or what is wrong */
export const toOrderPrice = (priceText: string, form: CurrencyForm, rates: ExchangeRate[]): OrderPrice | string => {
  const unitPrice = priceText.trim() ? Number(priceText) : 0;
  if (!(unitPrice >= 0)) return "Enter the price as a number.";
  if (Math.abs(unitPrice * 100 - Math.round(unitPrice * 100)) > 1e-6) return "A price has at most 2 decimals.";
  if (form.currency === "ETB") return { unitPrice, currency: "ETB", rate: null, rateName: null };
  const rate = rateOf(form, rates);
  if (!rate) return "Choose or type the exchange rate.";
  return { unitPrice, currency: "USD", rate: rate.rate, rateName: rate.rateName };
};

/** The ETB value of a typed price, or null */
export const etbOf = (priceText: string, form: CurrencyForm, rates: ExchangeRate[]) => {
  const price = Number(priceText);
  const rate = rateOf(form, rates);
  return priceText.trim() && price > 0 && rate ? Math.round(price * rate.rate * 100) / 100 : null;
};

export const useRates = () => useListExchangeRatesQuery().data?.data ?? [];

/** ETB or USD, and for USD the exchange rate: one from Settings or typed */
export function CurrencyFields({ value, onChange, rates }: { value: CurrencyForm; onChange: (value: CurrencyForm) => void; rates: ExchangeRate[] }) {
  const rateChoice = value.rateChoice || defaultRate(rates)?.id || TYPED_RATE;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-gray-700">Currency</legend>
        <div className="flex gap-2">
          {(["ETB", "USD"] as const).map((currency) => (
            <button
              key={currency}
              type="button"
              aria-pressed={value.currency === currency}
              onClick={() => onChange({ ...value, currency, rateChoice: currency === "USD" ? rateChoice : "" })}
              className={clsx(
                "min-h-11 flex-1 rounded-lg border px-3 text-sm font-medium",
                value.currency === currency ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-brand-300",
              )}
            >
              {currency === "ETB" ? "Birr (ETB)" : "Dollar (USD)"}
            </button>
          ))}
        </div>
      </fieldset>
      {value.currency === "USD" && (
        <div className="space-y-2">
          <Combobox
            label="Exchange rate"
            isRequired
            value={rateChoice}
            onChange={(choice) => onChange({ ...value, rateChoice: choice ?? TYPED_RATE })}
            options={[
              ...rates.map((rate) => ({ value: rate.id, label: rate.isDefault ? `${rate.name} (default)` : rate.name, description: `1 USD = ${formatRate(rate.rate)} ETB` })),
              { value: TYPED_RATE, label: "Type a rate", description: "Any rate for this order" },
            ]}
          />
          {rateChoice === TYPED_RATE && (
            <label className="block">
              <span className="sr-only">1 USD in ETB</span>
              <div className="relative">
                <input
                  inputMode="decimal"
                  value={value.rateText}
                  onChange={(event) => onChange({ ...value, rateChoice: TYPED_RATE, rateText: decimalText(event.target.value) })}
                  placeholder="1 USD in ETB, e.g. 180"
                  className={clsx(inputClasses, "pr-12")}
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">ETB</span>
              </div>
            </label>
          )}
        </div>
      )}
    </div>
  );
}

/** One price box, with the ETB value under it when the price is in USD */
export function PriceInput({
  label = "Price of one unit",
  value,
  onChange,
  currency,
  form,
  rates,
  compact = false,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  currency: OrderCurrency;
  form: CurrencyForm;
  rates: ExchangeRate[];
  compact?: boolean;
}) {
  const etb = currency === "USD" ? etbOf(value, form, rates) : null;
  return (
    <label className="block">
      <span className={compact ? "sr-only" : "mb-1.5 block text-sm font-medium text-gray-700"}>
        {label} <span className="font-normal text-gray-500">(optional)</span>
      </span>
      <div className="relative">
        {currency === "USD" && <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-500">$</span>}
        <input
          inputMode="decimal"
          value={value}
          aria-label={compact ? label : undefined}
          onChange={(event) => onChange(decimalText(event.target.value))}
          placeholder={currency === "USD" ? "12.50" : "1450"}
          className={clsx(inputClasses, currency === "USD" ? "pl-7" : "pr-12")}
        />
        {currency === "ETB" && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">ETB</span>}
      </div>
      {etb !== null && <span className="mt-1 block text-xs text-gray-500">= {formatMoney(etb)}</span>}
    </label>
  );
}
