import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscountsView } from "@/components/discounts/discounts-view";

export const metadata: Metadata = { title: "Discounts" };

export default function DiscountsPage() {
  // The tab and the page number are in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <DiscountsView />
    </Suspense>
  );
}
