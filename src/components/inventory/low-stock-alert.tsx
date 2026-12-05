"use client";

import { BellRing, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { getErrorMessage } from "@/lib/api-error";
import { wholeText } from "@/lib/numbers";
import { useSetLowStockLevelMutation } from "@/store/api/inventory.api";

/** This variation's own low-stock alert: higher or lower than the company default */
export function LowStockAlert({ variationId, level, onHand }: { variationId: string; level: number; onHand: number }) {
  const [text, setText] = useState(String(level));
  const [notice, setNotice] = useState("");
  const [save, { isLoading, error, reset }] = useSetLowStockLevelMutation();
  const value = Number(text || 0);
  const isChanged = text !== "" && value !== level;
  const change = (next: string) => {
    setText(next);
    setNotice("");
    reset();
  };

  return (
    <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <BellRing className="size-4 text-gray-400" aria-hidden /> Low-stock alert
        </h2>
        <p className="mt-0.5 text-sm text-gray-500">
          Shows as low when {level === 0 ? "— no alert now" : <>{level} or fewer are in stock{onHand > 0 && onHand <= level && <span className="font-medium text-amber-700"> (low now)</span>}</>}.{" "}
          The default for new products is in{" "}
          <Link href="/settings#stock" className="font-medium text-brand-700 hover:underline">
            Settings
          </Link>
          .
        </p>
      </div>
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}
      <form
        noValidate
        className="flex flex-wrap items-center gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!isChanged) return;
          const result = await save({ id: variationId, lowStockLevel: value });
          if (result.data) setNotice(value === 0 ? "Alert switched off for this product." : `Alerts when ${value} or fewer are left.`);
        }}
      >
        <IconButton icon={Minus} label="Lower the alert" onClick={() => change(String(Math.max(0, value - 1)))} disabled={isLoading || value <= 0} />
        <input
          aria-label="Alert at (units)"
          inputMode="numeric"
          value={text}
          onChange={(event) => change(wholeText(event.target.value).slice(0, 6))}
          className="h-11 w-20 rounded-lg border border-gray-300 px-3 text-center text-sm tabular-nums focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
        />
        <IconButton icon={Plus} label="Raise the alert" onClick={() => change(String(Math.min(999_999, value + 1)))} disabled={isLoading} />
        <Button type="submit" isLoading={isLoading} disabled={!isChanged}>
          Save
        </Button>
      </form>
    </section>
  );
}
