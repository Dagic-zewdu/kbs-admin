import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportsView } from "@/components/reports/reports-view";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  // The tab and period are in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <ReportsView />
    </Suspense>
  );
}
