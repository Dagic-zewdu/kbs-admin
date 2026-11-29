import type { Metadata } from "next";
import { Suspense } from "react";
import { TitheView } from "@/components/tithe/tithe-view";

export const metadata: Metadata = { title: "Tithe" };

export default function TithePage() {
  // The page number is in the URL, which needs a Suspense boundary
  return (
    <Suspense>
      <TitheView />
    </Suspense>
  );
}
