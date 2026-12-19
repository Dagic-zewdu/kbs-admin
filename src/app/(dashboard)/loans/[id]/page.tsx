"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { LenderView } from "@/components/loans/lender-view";

export default function LenderPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Suspense>
      <LenderView key={id} id={id} />
    </Suspense>
  );
}
