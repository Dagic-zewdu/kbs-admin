"use client";

import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export default function DashboardPage() {
  // The period is in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <DashboardView />
    </Suspense>
  );
}
