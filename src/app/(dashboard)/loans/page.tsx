import type { Metadata } from "next";
import { Suspense } from "react";
import { LoansView } from "@/components/loans/loans-view";

export const metadata: Metadata = { title: "Loans" };

export default function LoansPage() {
  // The page number is in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <LoansView />
    </Suspense>
  );
}
